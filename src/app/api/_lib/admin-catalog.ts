import "server-only";
import { z } from "zod";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import type { CategoryGroupRow, NewProductType, VariationSetRow } from "@/types/db";
import {
  deleteGroups,
  findCategoryById,
  findCategoryBySlug,
  insertGroups,
  listGroups,
  productCountByCategory,
  slugTaken,
  updateGroup,
  updateProduct,
} from "@/db/queries/catalog";
import {
  countProductsInType,
  deleteType,
  findTypeById,
  insertType,
  listTypesWithCounts,
  nextTypePosition,
  productSlugOutsideType,
  typeSlugTaken,
  updateType,
} from "@/db/queries/product-types";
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
import type { CategoryInput, ChoiceIn, PictureKind, ProductTypeInputOut } from "@/types/api/admin-catalog";
import type { QuantityTier } from "@/types/product";
import { defaultAllLabel, toAdminCategory, toAdminProductDetail, toAdminProductType, toVariationSet } from "@/utils/api/admin-catalog";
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
  /* the menu item it is shown under; null = its own menu item (made from its name and address).
     Left out = unchanged on PATCH (its own on create, and reset to its own when the category changes) */
  typeId: z.uuid().nullable().optional(),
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
  highlights: z
    .array(z.object({ art: artKind, color: hex.optional(), tone: z.string().trim().min(1).max(80) }))
    .max(6)
    .optional(),
  visible: z.boolean(),
  groups: z.array(groupInput).max(40),
});
export const categoryPatch = categoryInput.partial();

/* a menu item (product type) in a category's section */
export const productTypeInput = z.object({
  categorySlug: z.string().trim().min(1, "Choose a category"),
  /* the section's slug; null = no section (not shown in the menu) */
  groupSlug: z.string().trim().nullable().optional(),
  name: z.string().trim().min(1, "Give the menu item a name.").max(120),
  slug: optionalSlug,
  intro: z.string().trim().max(2000).optional(),
  /* picture URL (or { uploadId }); null removes it */
  picture: z.union([pictureUrl, z.object({ uploadId: z.uuid() })]).nullable().optional(),
});
export const productTypePatch = productTypeInput.omit({ categorySlug: true }).partial();

/* PUT /api/admin/product-types/order: one section's menu items in their new order */
export const productTypeOrderInput = z.object({
  ids: z
    .array(z.uuid())
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, "A menu item is listed twice"),
});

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
  Every picture must be a confirmed upload of the right kind (looked up by id, or by URL),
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
  const ok = (u: { confirmed: boolean; kind: string }) => u.confirmed && u.kind === kind;

  return pics.map((p, i) => {
    const key = pics.length === 1 && field !== "photos" ? field : `${field}.${i}`;
    if (p.uploadId) {
      const up = byId.find((u) => u.id === p.uploadId);
      if (!up || !ok(up)) throw unprocessable("A picture hasn't finished uploading. Try adding it again.", { [key]: "Upload not found" });
      return { url: up.url, alt: p.alt ?? "" };
    }
    const url = p.url!;
    if (!keep.includes(url) && !byUrl.some((u) => u.url === url && ok(u)))
      throw unprocessable("A picture hasn't been uploaded to the shop. Try adding it again.", { [key]: "Upload not found" });
    return { url, alt: p.alt ?? "" };
  });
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

/* typeId: the menu item the product will be in (undefined for a new one of its own); another menu item
   with the same address would open instead of the product */
export async function assertProductSlugFree(
  categoryId: string,
  slug: string,
  exceptId: string | undefined,
  typeId: string | undefined,
  tx: Tx = db,
) {
  if (await slugTaken(categoryId, slug, exceptId, tx))
    throw conflict("Another product in this category already uses that web address.", { slug: "Already used" });
  if (await typeSlugTaken(categoryId, slug, typeId, tx))
    throw conflict("A menu item in this category already uses that web address.", { slug: "Already used by a menu item" });
}

export async function loadProductDetail(code: string, tx: Tx = db) {
  const row = await findAdminProductByCode(code, tx);
  if (!row) throw notFound("That product");
  return toAdminProductDetail(row);
}

/* ---------- product types (menu items) on products ---------- */

type TypeRef = { id: string; categoryId: string; groupId: string | null; slug: string; name: string; intro: string; picture: string | null };

/*
  Which menu item a saved product goes in. `wanted`: the editor's choice (undefined = unchanged).
  "join" = an existing item it shares (or will share) with other products; "own" = an item of its
  own: the one it already has alone (`keep`), or a new one made after the product is saved.
*/
export async function planProductType(
  categoryId: string,
  categoryName: string,
  wanted: string | null | undefined,
  prev: { id: string; typeId: string | null; categoryId: string } | null,
  tx: Tx,
): Promise<{ kind: "join"; type: TypeRef } | { kind: "own"; keep?: TypeRef }> {
  const sameCategory = prev?.categoryId === categoryId;
  const choice = wanted !== undefined ? wanted : sameCategory ? (prev?.typeId ?? null) : null;
  /* the item it is alone in now, kept as its own */
  const alone = async () => {
    if (!prev?.typeId || !sameCategory) return undefined;
    const t = await findTypeById(prev.typeId, tx);
    return t && (await countProductsInType(t.id, tx)) <= 1 ? t : undefined;
  };
  if (choice === null) return { kind: "own", keep: await alone() };
  const type = await findTypeById(choice, tx);
  if (!type || type.categoryId !== categoryId)
    throw unprocessable(`That menu item isn't in ${categoryName}.`, { typeId: "Choose a menu item in this category" });
  if (choice === prev?.typeId && (await alone())) return { kind: "own", keep: type };
  return { kind: "join", type };
}

/*
  Puts the product in the planned menu item. Joining: the product takes the item's section.
  Its own: a kept item follows the product's section, and its name and address when they were the
  product's; a new one is made from the product. An item of its own it left behind, now empty and
  still named after it, is removed.
*/
export async function applyProductType(
  plan: Awaited<ReturnType<typeof planProductType>>,
  product: { id: string; categoryId: string; groupId: string | null; slug: string; name: string },
  prev: { typeId: string | null; slug: string; name: string } | null,
  tx: Tx,
) {
  let typeId: string;
  let groupId = product.groupId;
  if (plan.kind === "join") {
    typeId = plan.type.id;
    groupId = plan.type.groupId;
  } else if (plan.keep) {
    const t = plan.keep;
    const values: Partial<NewProductType> = { groupId: product.groupId, updatedAt: new Date() };
    if (prev && t.name === prev.name) values.name = product.name;
    if (prev && t.slug === prev.slug && product.slug !== t.slug && !(await typeSlugTaken(t.categoryId, product.slug, t.id, tx)))
      values.slug = product.slug;
    await updateType(t.id, values, tx);
    typeId = t.id;
  } else {
    /* the product's own address, unless a menu item somehow has it already */
    let slug = product.slug;
    for (let n = 2; await typeSlugTaken(product.categoryId, slug, undefined, tx); n++) slug = `${product.slug}-${n}`;
    const row = await insertType(
      {
        categoryId: product.categoryId,
        groupId: product.groupId,
        slug,
        name: product.name,
        position: await nextTypePosition(product.categoryId, tx),
      },
      tx,
    );
    typeId = row.id;
  }
  await updateProduct(product.id, { typeId, groupId }, tx);

  /* the item it left, when it was only ever this product's */
  if (prev?.typeId && prev.typeId !== typeId) {
    const old = await findTypeById(prev.typeId, tx);
    if (old && old.slug === prev.slug && !old.picture && !old.intro && (await countProductsInType(old.id, tx)) === 0)
      await deleteType(old.id, tx);
  }
}

/* ---------- product types (the categories page) ---------- */

/* the section (by slug) inside the category; null = none */
export async function resolveTypeGroup(categoryId: string, categoryName: string, groupSlug: string | null | undefined, tx: Tx) {
  if (!groupSlug) return null;
  const found = (await listGroups(categoryId, tx)).find((g) => g.slug === groupSlug);
  if (!found) throw unprocessable(`That section isn't in ${categoryName}.`, { groupSlug: "Choose a section in this category" });
  return found.id;
}

/*
  A menu item's address must be free in its category: no other menu item, and no product outside
  this item, may use it (its address would open the wrong page).
*/
export async function assertTypeSlugFree(categoryId: string, slug: string, typeId: string | undefined, tx: Tx) {
  if (await typeSlugTaken(categoryId, slug, typeId, tx))
    throw conflict("Another menu item in this category already uses that web address.", { slug: "Already used" });
  const product = await productSlugOutsideType(categoryId, slug, typeId, tx);
  if (product)
    throw conflict(`${product.name} already uses that web address in this category.`, { slug: "Already used by a product" });
}

/* menu item picture: undefined = unchanged, null = removed, else a checked URL */
export async function resolveTypePicture(picture: ProductTypeInputOut["picture"], current: string | null, tx: Tx) {
  if (picture === undefined || picture === null) return picture;
  const pic = typeof picture === "string" ? { url: picture } : { uploadId: picture.uploadId };
  const [out] = await resolvePictures([pic], "category_image", current ? [current] : [], "picture", tx);
  return out.url;
}

/* one menu item as the categories page shows it */
export async function loadAdminType(id: string, tx: Tx = db) {
  const type = await findTypeById(id, tx);
  if (!type) throw notFound("That menu item");
  const [rows, groups, category] = await Promise.all([
    listTypesWithCounts(type.categoryId, tx),
    listGroups(type.categoryId, tx),
    findCategoryById(type.categoryId, tx),
  ]);
  const row = rows.find((r) => r.type.id === id)!;
  return toAdminProductType(row, { slug: category!.slug, groups });
}

/* ---------- categories ---------- */

export async function loadAdminCategory(slug: string, tx: Tx = db) {
  const [row, counts] = await Promise.all([findCategoryWithGroups(slug, tx), productCountByCategory(tx)]);
  if (!row) throw notFound("That category");
  return toAdminCategory(row, counts, await listTypesWithCounts(row.id, tx));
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

/* category picture: undefined = unchanged, null = removed, else a checked URL */
export async function resolveCategoryImage(image: CategoryInput["image"], current: string | null, tx: Tx) {
  if (image === undefined || image === null) return image;
  const pic = typeof image === "string" ? { url: image } : { uploadId: image.uploadId };
  const [out] = await resolvePictures([pic], "category_image", current ? [current] : [], "image", tx);
  return out.url;
}
