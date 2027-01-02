import "server-only";
import { z } from "zod";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import type { CategoryGroupRow, VariationSetRow } from "@/types/db";
import {
  deleteGroups,
  findCategoryBySlug,
  insertGroups,
  listGroups,
  productCountByCategory,
  slugTaken,
  updateGroup,
} from "@/db/queries/catalog";
import { findUploads } from "@/db/queries/uploads";
import { findVariationSetsByIds, listVariationSets, variationUsage } from "@/db/queries/variations";
import {
  findAdminProductByCode,
  findCategoryClash,
  findCategoryWithGroups,
  findConfirmedUploadsByUrl,
  moveGroupProducts,
} from "@/db/queries/admin-catalog-routes";
import type { ArtKind } from "@/types/art";
import type { CategoryInput, ChoiceIn, PictureKind, ProductInput } from "@/types/api/admin-catalog";
import type { QuantityTier } from "@/types/product";
import { defaultAllLabel, toAdminCategory, toAdminProductDetail, toVariationSet } from "@/utils/api/admin-catalog";
import { slugify } from "@/utils/format";
import { conflict, notFound, unprocessable } from "./errors";

/* Shared by the admin product, category and variation routes (docs/02 4.3–4.5, rules in docs/03 4.1–4.3). */

/* ---------- small zod pieces ---------- */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugMessage = "Use lower-case letters, numbers and dashes";

/* empty string means "make it from the name" */
const optionalSlug = z
  .string()
  .trim()
  .max(120)
  .refine((s) => s === "" || SLUG.test(s), slugMessage)
  .optional();

const cents = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;
const money = z.number().finite().refine(cents, "Use at most two decimal places");
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour like #07aaf7");
/* absolute URL, or a site path for seeded pictures */
const pictureUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((u) => /^https?:\/\//i.test(u) || u.startsWith("/"), "Use a picture uploaded to the shop");
const artKind = z.string().trim().min(1, "Choose a drawing").max(40) as unknown as z.ZodType<ArtKind>;

/* a picture: an upload id from POST /api/uploads, or a URL already in use */
const picture = z
  .object({ uploadId: z.uuid().optional(), url: pictureUrl.optional(), alt: z.string().trim().max(200).optional() })
  .refine((p) => p.uploadId || p.url, "Choose a picture");

/* ---------- inputs ---------- */

/*
  Typed-size pricing (products.custom_size). The admin may type the sides either way round:
  each pair is turned landscape (W = the long side) before checking, which is how the shop
  compares a shopper's size (utils/pricing.ts customSizeProblem). Errors are keyed "customSize".
*/
const sizeSide = z.number().positive("Enter a size above zero").max(1000, "Too large");
const customSize = z
  .object({
    unit: z.enum(["ft", "in", "cm"]),
    rate: z.number().positive("Enter a rate above zero").max(100000, "Too large"),
    minW: sizeSide,
    minH: sizeSide,
    maxW: sizeSide,
    maxH: sizeSide,
  })
  .transform(({ unit, rate, minW, minH, maxW, maxH }) => ({
    unit,
    rate,
    minW: Math.max(minW, minH),
    minH: Math.min(minW, minH),
    maxW: Math.max(maxW, maxH),
    maxH: Math.min(maxW, maxH),
  }))
  .refine((c) => c.minW <= c.maxW && c.minH <= c.maxH, "The smallest size must fit inside the largest size");

export const productInput = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(120),
  slug: optionalSlug,
  categorySlug: z.string().trim().min(1, "Choose a category"),
  /* the group's slug; its name (what the editor's select holds) is accepted too. null = no group */
  groupSlug: z.string().trim().nullable().optional(),
  description: z.string().trim().max(2000),
  price: money.refine((n) => n > 0, "Enter a price above zero"),
  unitLabel: z.string().trim().min(1, "Enter what one unit is called").max(30),
  minQuantity: z.number().int().positive().optional(),
  tiers: z
    .array(z.object({ qty: z.number().int().positive(), discount: z.number().min(0).max(0.9) }))
    .min(1, "Add at least one price break")
    .max(20),
  variationIds: z.array(z.uuid()).max(20),
  status: z.enum(["published", "draft"]),
  photos: z.array(picture).max(10, "Up to 10 photos"),
  /* null = no video; left out = unchanged on PATCH (none on create) */
  video: picture.nullable().optional(),
  art: artKind,
  color: hex.nullable().optional(),
  badges: z.array(z.string().trim().min(1).max(30)).max(4).optional(),
  highlights: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  storyTitle: z.string().trim().max(120).optional(),
  story: z.array(z.object({ title: z.string().trim().max(120), body: z.string().trim().max(2000) })).max(20).optional(),
  specs: z.array(z.object({ label: z.string().trim().max(60), value: z.string().trim().max(200) })).max(40).optional(),
  turnaround: z.string().trim().max(120).optional(),
  /* null = shoppers can't type their own size; left out = unchanged on PATCH (off on create) */
  customSize: customSize.nullable().optional(),
});
export const productPatch = productInput.partial();

const groupInput = z.object({
  slug: optionalSlug,
  name: z.string().trim().max(80),
  allLabel: z.string().trim().max(120).optional(),
  /* set on a section being removed: its products move to the section with this slug */
  moveProductsTo: z.string().trim().min(1).optional(),
});

export const categoryInput = z.object({
  name: z.string().trim().min(1, "Give the category a name.").max(80),
  slug: optionalSlug,
  title: z.string().trim().max(160).optional(),
  intro: z.string().trim().max(2000),
  art: artKind,
  color: hex.nullable().optional(),
  tone: z.string().trim().min(1).max(80),
  /* picture URL (or { uploadId }); null removes it */
  image: z.union([pictureUrl, z.object({ uploadId: z.uuid() })]).nullable().optional(),
  imagePosition: z.string().trim().max(40).nullable().optional(),
  /* category page banner: picture like `image`, and its background colour; null = none */
  bannerImage: z.union([pictureUrl, z.object({ uploadId: z.uuid() })]).nullable().optional(),
  bannerColor: hex.nullable().optional(),
  highlights: z
    .array(z.object({ art: artKind, color: hex.optional(), tone: z.string().trim().min(1).max(80) }))
    .max(6)
    .optional(),
  visible: z.boolean(),
  groups: z.array(groupInput).max(40),
});
export const categoryPatch = categoryInput.partial();

export const choiceInput = z.object({
  key: optionalSlug,
  /* the UI's OptionChoice calls the key "id" */
  id: z.string().trim().max(120).optional(),
  label: z.string().trim().min(1, "Give the choice a label").max(80),
  detail: z.string().trim().max(200).nullable().optional(),
  hex: hex.nullable().optional(),
  priceDelta: money.refine((n) => Math.abs(n) <= 1_000_000, "Too large").optional(),
  priceFactor: z.number().positive().max(100).optional(),
  recommended: z.boolean().optional(),
  size: z.object({ w: z.number().positive().max(1000), h: z.number().positive().max(1000) }).nullable().optional(),
});

export const variationInput = z.object({
  key: optionalSlug,
  name: z.string().trim().min(1, "Give the variation a name").max(80),
  display: z.enum(["swatch", "pill", "card", "shape", "material", "select"]),
  required: z.boolean(),
  choices: z.array(choiceInput).min(1, "Add at least one choice").max(200),
});
export const variationPatch = variationInput.partial();

/* ---------- slugs ---------- */

/* the slug sent, or one made from the name; 400-style error when nothing usable is left */
export function slugOrFromName(slug: string | undefined, name: string, field = "slug") {
  const out = slug || slugify(name);
  if (!out) throw unprocessable("Enter a web address using letters or numbers.", { [field]: "Use letters or numbers" });
  return out;
}

/* ---------- pictures ---------- */

/*
  Every picture (or product video) must be a confirmed upload of the right kind (looked up by id, or by URL),
  unless its URL is already in use on this record (seeded or saved earlier).
*/
export async function resolvePictures(
  pics: { uploadId?: string; url?: string; alt?: string }[],
  kind: PictureKind,
  keep: string[],
  field: string,
  tx: Tx = db,
) {
  const ids = pics.flatMap((p) => (p.uploadId ? [p.uploadId] : []));
  const urls = pics.flatMap((p) => (!p.uploadId && p.url && !keep.includes(p.url) ? [p.url] : []));
  const [byId, byUrl] = await Promise.all([findUploads(ids, tx), findConfirmedUploadsByUrl(urls, tx)]);
  const what = kind === "product_video" ? "The video" : "A picture";
  const ok = (u: { confirmed: boolean; kind: string }) => u.confirmed && u.kind === kind;

  return pics.map((p, i) => {
    const key = pics.length === 1 && field !== "photos" ? field : `${field}.${i}`;
    if (p.uploadId) {
      const up = byId.find((u) => u.id === p.uploadId);
      if (!up || !ok(up)) throw unprocessable(`${what} hasn't finished uploading. Try adding it again.`, { [key]: "Upload not found" });
      return { url: up.url, alt: p.alt ?? "" };
    }
    const url = p.url!;
    if (!keep.includes(url) && !byUrl.some((u) => u.url === url && ok(u)))
      throw unprocessable(`${what} hasn't been uploaded to the shop. Try adding it again.`, { [key]: "Upload not found" });
    return { url, alt: p.alt ?? "" };
  });
}

/* product video: undefined = unchanged, null = none, else the address of a checked upload */
export async function resolveProductVideo(video: ProductInput["video"], current: string | null, tx: Tx) {
  if (!video) return video;
  const [out] = await resolvePictures([video], "product_video", current ? [current] : [], "video", tx);
  return out.url;
}

/* ---------- products ---------- */

/* category by slug, and the group (slug or name) inside it */
export async function resolveCategoryAndGroup(categorySlug: string, group: string | null | undefined, tx: Tx = db) {
  const category = await findCategoryBySlug(categorySlug, tx);
  if (!category) throw unprocessable("That category doesn't exist.", { categorySlug: "Choose a category" });
  if (!group) return { category, groupId: null as string | null };
  const groups = await listGroups(category.id, tx);
  const found =
    groups.find((g) => g.slug === group) ?? groups.find((g) => g.name.toLowerCase() === group.toLowerCase());
  if (!found) throw unprocessable(`That section isn't in ${category.name}.`, { groupSlug: "Choose a section in this category" });
  return { category, groupId: found.id as string | null };
}

/* sorted by quantity, no repeats; the first quantity is the minimum order */
export function normaliseTiers(tiers: QuantityTier[], minQuantity?: number) {
  const sorted = [...tiers].sort((a, b) => a.qty - b.qty).map((t) => ({ qty: t.qty, discount: t.discount }));
  if (minQuantity !== undefined) {
    if (sorted.length > 1 && minQuantity >= sorted[1].qty)
      throw unprocessable("The minimum quantity must be below the second price break.", { minQuantity: "Too high" });
    sorted[0] = { ...sorted[0], qty: minQuantity };
  }
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].qty === sorted[i - 1].qty)
      throw unprocessable("Two price breaks have the same quantity.", { tiers: "Use a different quantity for each" });
  }
  return { tiers: sorted, minQuantity: sorted[0].qty };
}

/* every set exists and no two share a key (one "size" per product) */
export async function checkVariationIds(ids: string[], tx: Tx = db) {
  if (new Set(ids).size !== ids.length) throw unprocessable("A variation is listed twice.", { variationIds: "Listed twice" });
  const sets = await findVariationSetsByIds(ids, tx);
  if (sets.length !== ids.length) throw unprocessable("A variation no longer exists.", { variationIds: "Variation not found" });
  const keys = sets.map((s) => s.key);
  const dup = keys.find((k, i) => keys.indexOf(k) !== i);
  if (dup) {
    const names = sets.filter((s) => s.key === dup).map((s) => s.name);
    throw unprocessable(`${names.join(" and ")} can't both be on one product.`, { variationIds: "Pick only one of these" });
  }
}

export async function assertProductSlugFree(categoryId: string, slug: string, exceptId: string | undefined, tx: Tx = db) {
  if (await slugTaken(categoryId, slug, exceptId, tx))
    throw conflict("Another product in this category already uses that web address.", { slug: "Already used" });
}

export async function loadProductDetail(code: string, tx: Tx = db) {
  const row = await findAdminProductByCode(code, tx);
  if (!row) throw notFound("That product");
  return toAdminProductDetail(row);
}

/* ---------- categories ---------- */

export async function loadAdminCategory(slug: string, tx: Tx = db) {
  const [row, counts] = await Promise.all([findCategoryWithGroups(slug, tx), productCountByCategory(tx)]);
  if (!row) throw notFound("That category");
  return toAdminCategory(row, counts);
}

/* name and slug unique across categories (CategoryForm's `others` check) */
export async function assertCategoryFree(name: string, slug: string, exceptId: string | undefined, tx: Tx = db) {
  const clash = await findCategoryClash(name, slug, exceptId, tx);
  if (!clash) return;
  if (clash.slug === slug) throw conflict("Another category already uses that web address.", { slug: "Already used" });
  throw conflict("There's already a category with this name.", { name: "Already used" });
}

/* ---------- variations ---------- */

/* every set with its usage, for /admin/variations and the product editor */
export async function listVariationSetsWithUsage(tx: Tx = db) {
  const [sets, usage] = await Promise.all([listVariationSets(tx), variationUsage(tx)]);
  return sets.map((s) => toVariationSet(s, usage.find((u) => u.setId === s.id)));
}

/*
  Choice rows ready for replaceChoices: keys from labels and unique within the set,
  swatches need a colour, print-size lists need a size on every choice (stored landscape, w ≥ h).
*/
export function prepareChoices(display: VariationSetRow["display"], choices: ChoiceIn[]) {
  const sized = choices.some((c) => c.size);
  const rows = choices.map((c, i) => {
    const key = c.key || slugify(c.id ?? "") || slugify(c.label);
    if (!key) throw unprocessable("Give each choice a label with letters or numbers.", { [`choices.${i}.label`]: "Use letters or numbers" });
    if (display === "swatch" && !c.hex)
      throw unprocessable(`Pick a colour for "${c.label}".`, { [`choices.${i}.hex`]: "Pick a colour" });
    if (display === "select" && sized && !c.size)
      throw unprocessable(`Give "${c.label}" a print size like the other choices.`, { [`choices.${i}.size`]: "Enter a size" });
    const w = c.size ? Math.max(c.size.w, c.size.h) : null;
    const h = c.size ? Math.min(c.size.w, c.size.h) : null;
    return {
      key,
      label: c.label,
      detail: c.detail || null,
      hex: c.hex ?? null,
      priceDelta: c.priceDelta ?? 0,
      priceFactor: c.priceFactor ?? 1,
      recommended: c.recommended ?? false,
      sizeW: w,
      sizeH: h,
    };
  });
  const keys = rows.map((r) => r.key);
  const dup = keys.findIndex((k, i) => keys.indexOf(k) !== i);
  if (dup !== -1)
    throw unprocessable(`Two choices are both called "${choices[dup].label}".`, { [`choices.${dup}.label`]: "Use a different label" });
  return rows;
}

/* ---------- category sections (groups) ---------- */

/*
  Diffs the sections sent with a category against the stored ones (docs/03 4.2):
  kept by slug and renamed in place, new ones inserted, missing ones deleted. A section
  sent with `moveProductsTo` is removed and its products move to that section; removing
  a section that still has products without a target is refused (422).
*/
export async function syncGroups(
  categoryId: string,
  input: CategoryInput["groups"],
  existing: CategoryGroupRow[],
  counts: { groupId: string | null; n: number }[],
  tx: Tx,
) {
  const removals = new Map<string, string>(); // removed slug -> target slug
  const kept: { slug: string; name: string; allLabel?: string; i: number }[] = [];
  input.forEach((g, i) => {
    if (g.moveProductsTo) {
      if (!g.slug) throw unprocessable("Say which section is being removed.", { [`groups.${i}.slug`]: "Missing" });
      removals.set(g.slug, g.moveProductsTo);
      return;
    }
    if (!g.name) throw unprocessable("A section needs a name.", { [`groups.${i}.name`]: "Give the section a name" });
    kept.push({ slug: slugOrFromName(g.slug, g.name, `groups.${i}.slug`), name: g.name, allLabel: g.allLabel, i });
  });

  const slugs = kept.map((g) => g.slug);
  const names = kept.map((g) => g.name.toLowerCase());
  const dupSlug = slugs.findIndex((s, i) => slugs.indexOf(s) !== i);
  if (dupSlug !== -1) throw unprocessable("Two sections have the same web address.", { [`groups.${kept[dupSlug].i}.slug`]: "Already used" });
  const dupName = names.findIndex((n, i) => names.indexOf(n) !== i);
  if (dupName !== -1) throw unprocessable("Two sections have the same name.", { [`groups.${kept[dupName].i}.name`]: "Already used" });

  const bySlug = new Map(existing.map((g) => [g.slug, g]));
  for (const slug of removals.keys()) {
    if (!bySlug.has(slug)) throw unprocessable("A section being removed doesn't exist.", { groups: `No section "${slug}"` });
    if (slugs.includes(slug)) throw unprocessable("A section can't be kept and removed at once.", { groups: slug });
  }

  /* insert new, update kept (name, label, order) */
  const ids = new Map<string, string>();
  for (const [position, g] of kept.entries()) {
    const old = bySlug.get(g.slug);
    if (old) {
      const wasDefault = old.allLabel === defaultAllLabel(old.name);
      const allLabel = g.allLabel || (wasDefault ? defaultAllLabel(g.name) : old.allLabel);
      await updateGroup(old.id, { name: g.name, allLabel, position }, tx);
      ids.set(g.slug, old.id);
    } else {
      const [row] = await insertGroups(
        [{ categoryId, slug: g.slug, name: g.name, allLabel: g.allLabel || defaultAllLabel(g.name), position }],
        tx,
      );
      ids.set(g.slug, row.id);
    }
  }

  /* move products out of removed sections, then delete them */
  const removed = existing.filter((g) => !ids.has(g.slug));
  for (const g of removed) {
    const n = counts.find((c) => c.groupId === g.id)?.n ?? 0;
    const target = removals.get(g.slug);
    if (!n) continue;
    if (!target)
      throw unprocessable(`"${g.name}" still has ${n} product${n === 1 ? "" : "s"}. Choose a section to move them to.`, {
        groups: `Move the products in ${g.name} first`,
      });
    const targetId = ids.get(target);
    if (!targetId) throw unprocessable(`Products in "${g.name}" can only move to a section that is kept.`, { groups: target });
    await moveGroupProducts([g.id], targetId, tx);
  }
  await deleteGroups(removed.map((g) => g.id), tx);
}

/* category or banner picture: undefined = unchanged, null = removed, else a checked URL */
export async function resolveCategoryImage(image: CategoryInput["image"], current: string | null, tx: Tx, field: "image" | "bannerImage" = "image") {
  if (image === undefined || image === null) return image;
  const pic = typeof image === "string" ? { url: image } : { uploadId: image.uploadId };
  const [out] = await resolvePictures([pic], "category_image", current ? [current] : [], field, tx);
  return out.url;
}
