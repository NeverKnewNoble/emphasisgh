import type { AdminCategoryDetail, AdminProductDetail, AdminVariationSet, ChoiceIn, ProductForAdmin } from "@/types/api/admin-catalog";
import type { CategoryGroupRow, CategoryRow, ProductImageRow, VariationChoiceRow, VariationSetRow } from "@/types/db";
import type { AdminCategoryOption, AdminProduct } from "@/types/admin";
import type { OptionChoice } from "@/types/product";

/* Pure row → admin UI mappers for the admin product, category and variation routes (_lib/admin-catalog.ts). */

/* ---------- products ---------- */

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const toAdminProduct = (p: ProductForAdmin): AdminProduct => ({
  id: p.code,
  name: p.name,
  slug: p.slug,
  categorySlug: p.category.slug,
  categoryName: p.category.name,
  groupName: p.group?.name ?? "",
  art: p.art,
  color: p.color ?? undefined,
  description: p.summary,
  price: p.unitPrice,
  unitLabel: p.unitLabel,
  tiers: p.tiers,
  variationIds: p.variations.map((v) => v.setId),
  customSize: p.customSize ?? null,
  status: p.status,
  updated: isoDate(p.updatedAt),
});

export const toAdminProductDetail = (p: ProductForAdmin & { images: ProductImageRow[] }): AdminProductDetail => ({
  ...toAdminProduct(p),
  groupSlug: p.group?.slug,
  minQuantity: p.minQuantity,
  photos: p.images.map((i) => ({ url: i.url, alt: i.alt })),
  video: p.videoUrl ?? undefined,
  badges: p.badges,
  highlights: p.highlights,
  storyTitle: p.storyTitle,
  story: p.story,
  specs: p.specs,
  turnaround: p.turnaround,
  publishedAt: p.publishedAt?.toISOString(),
});

/* ---------- categories ---------- */

export function toAdminCategory(
  c: CategoryRow & { groups: CategoryGroupRow[] },
  counts: { categoryId: string; groupId: string | null; n: number }[],
): AdminCategoryDetail {
  const mine = counts.filter((r) => r.categoryId === c.id);
  return {
    slug: c.slug,
    name: c.name,
    title: c.title,
    intro: c.intro,
    art: c.art,
    color: c.color ?? undefined,
    tone: c.tone,
    visible: c.visible,
    image: c.image ?? undefined,
    imagePosition: c.imagePosition ?? undefined,
    bannerImage: c.bannerImage ?? undefined,
    bannerColor: c.bannerColor ?? undefined,
    highlights: c.highlights,
    productCount: mine.reduce((sum, r) => sum + r.n, 0),
    groups: c.groups.map((g) => ({
      slug: g.slug,
      name: g.name,
      allLabel: g.allLabel,
      productCount: mine.find((r) => r.groupId === g.id)?.n ?? 0,
    })),
  };
}

export const defaultAllLabel = (groupName: string) => `Shop all ${groupName.toLowerCase()}`;

/* category options for the product editor's selects (group names, as the editor uses) */
export const toCategoryOptions = (rows: (CategoryRow & { groups: CategoryGroupRow[] })[]): AdminCategoryOption[] =>
  rows.map((c) => ({ slug: c.slug, name: c.name, groups: c.groups.map((g) => g.name) }));

/* ---------- variations ---------- */

export const toOptionChoice = (c: VariationChoiceRow): OptionChoice => ({
  id: c.key,
  label: c.label,
  ...(c.detail != null && { detail: c.detail }),
  ...(c.hex != null && { hex: c.hex }),
  ...(c.priceDelta !== 0 && { priceDelta: c.priceDelta }),
  ...(c.priceFactor !== 1 && { priceFactor: c.priceFactor }),
  ...(c.recommended && { recommended: true }),
  ...(c.sizeW != null && c.sizeH != null && { size: { w: c.sizeW, h: c.sizeH } }),
});

export const toVariationSet = (
  s: VariationSetRow & { choices: VariationChoiceRow[] },
  usage?: { productCount: number; categories: string[] | null },
): AdminVariationSet => ({
  id: s.id,
  key: s.key,
  name: s.name,
  display: s.display,
  required: s.required,
  choices: s.choices.map(toOptionChoice),
  productCount: usage?.productCount ?? 0,
  categories: (usage?.categories ?? []).filter(Boolean).sort(),
});

/* rows already stored, checked again when only the display changes */
export const storedChoicesAsInput = (rows: VariationChoiceRow[]): ChoiceIn[] =>
  rows.map((c) => ({
    key: c.key,
    label: c.label,
    detail: c.detail,
    hex: c.hex,
    priceDelta: c.priceDelta,
    priceFactor: c.priceFactor,
    recommended: c.recommended,
    size: c.sizeW != null && c.sizeH != null ? { w: c.sizeW, h: c.sizeH } : null,
  }));
