import type { CategoryWithProducts, ItemProductRow, ItemsGroupRow } from "@/types/api/catalog";
import type { ShopCategory, ShopItem } from "@/types/catalog";

/*
  A group's menu items, in order: each product type with at least one published product, and each
  published product with no type. `slug` is what goes after /shop/{category}/: the type's slug when it
  holds 2+ products (its list page), else the one product's own slug (its page), so
  /shop/{category}/{item.slug} is always the right link. `count` says which it is.
*/
export function groupItems(g: ItemsGroupRow): ShopItem[] {
  const card = (p: ItemProductRow) => ({ art: p.art, color: p.color ?? undefined, picture: p.images[0]?.url });
  const fromTypes = g.types
    .filter((t) => t.products.length > 0)
    .map((t) => {
      const first = t.products[0];
      const cheapest = t.products.reduce((a, b) => (b.unitPrice < a.unitPrice ? b : a));
      const item: ShopItem = {
        slug: t.products.length === 1 ? first.slug : t.slug,
        name: t.name,
        ...card(first),
        picture: t.picture ?? first.images[0]?.url,
        count: t.products.length,
        fromPrice: cheapest.unitPrice,
        price: cheapest.unitPrice,
        unitLabel: cheapest.unitLabel,
      };
      return { position: t.position, item };
    });
  const loose = g.products.map((p) => ({
    position: p.position,
    item: { slug: p.slug, name: p.name, ...card(p), count: 1, fromPrice: p.unitPrice, price: p.unitPrice, unitLabel: p.unitLabel } as ShopItem,
  }));
  return [...fromTypes, ...loose].sort((a, b) => a.position - b.position).map(({ item }) => item);
}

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
      .map((g) => ({ slug: g.slug, name: g.name, allLabel: g.allLabel, items: groupItems(g) }))
      .filter((g) => g.items.length > 0),
  };
}

/* Every category/item pair once, for prebuilding /shop/[category]/[item] (product pages and 2+ type list pages) */
export const productParams = (cats: ShopCategory[]) =>
  cats.flatMap((cat) => cat.groups.flatMap((g) => g.items.map((item) => ({ category: cat.slug, item: item.slug })))).filter(
    (p, i, all) => all.findIndex((q) => q.category === p.category && q.item === p.item) === i,
  );

/* Other items in the product's group, for the related products row */
export const relatedItems = (cat: ShopCategory | null, groupName: string, slug: string): ShopItem[] =>
  (cat?.groups.find((g) => g.name === groupName)?.items ?? []).filter((i) => i.slug !== slug);
