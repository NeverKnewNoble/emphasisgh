import type { CategoryWithProducts } from "@/types/api/catalog";
import type { ShopCategory, ShopItem } from "@/types/catalog";

/* Category row with its groups and published products → the shape the shop pages render.
   Empty groups are left out; with no header tiles saved, the category's own drawing stands in. */
export function toShopCategory(row: CategoryWithProducts): ShopCategory {
  const color = row.color ?? undefined;
  return {
    slug: row.slug,
    name: row.name,
    title: row.title,
    intro: row.intro,
    highlights: row.highlights.length ? row.highlights : [{ art: row.art, color, tone: row.tone }],
    groups: row.groups
      .filter((g) => g.products.length > 0)
      .map((g) => ({
        slug: g.slug,
        name: g.name,
        allLabel: g.allLabel,
        items: g.products.map((p) => ({
          slug: p.slug,
          name: p.name,
          art: p.art,
          color: p.color ?? undefined,
          image: p.images[0]?.url,
          price: p.unitPrice,
          unitLabel: p.unitLabel,
        })),
      })),
  };
}

/* Every category/item pair once, for prebuilding product pages */
export const productParams = (cats: ShopCategory[]) =>
  cats.flatMap((cat) => cat.groups.flatMap((g) => g.items.map((item) => ({ category: cat.slug, item: item.slug })))).filter(
    (p, i, all) => all.findIndex((q) => q.category === p.category && q.item === p.item) === i,
  );

/* Other items in the product's group, for the related products row */
export const relatedItems = (cat: ShopCategory | null, groupName: string, slug: string): ShopItem[] =>
  (cat?.groups.find((g) => g.name === groupName)?.items ?? []).filter((i) => i.slug !== slug);
