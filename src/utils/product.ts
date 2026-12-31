import type { Category, ProductLinkInput, ShopItem } from "@/types/catalog";
import type { FavouriteItem } from "@/types/favourites";
import type { Product } from "@/types/product";
import { CATEGORIES, PRODUCT_OVERRIDES, PRODUCT_TEMPLATES } from "./sampleData";

/* Sample catalogue helpers below (allProductParams, getProduct, relatedItems, startingPrice) feed the
   database seed and the admin sample views; the shop pages read the database through _lib/catalog.ts */

/* Every category/item pair, for prebuilding product pages */
export const allProductParams = () =>
  CATEGORIES.flatMap((cat) => cat.groups.flatMap((g) => g.items.map((item) => ({ category: cat.slug, item: item.slug })))).filter(
    // the same item can sit in two groups; build each page once
    (p, i, all) => all.findIndex((q) => q.category === p.category && q.item === p.item) === i,
  );

/* Builds a full product from the catalogue item, its category template and any item overrides */
export function getProduct(categorySlug: string, itemSlug: string): Product | undefined {
  const catIndex = CATEGORIES.findIndex((c) => c.slug === categorySlug);
  const cat = CATEGORIES[catIndex];
  const template = PRODUCT_TEMPLATES[categorySlug];
  if (!cat || !template) return undefined;

  const group = cat.groups.find((g) => g.items.some((i) => i.slug === itemSlug));
  const itemIndex = group?.items.findIndex((i) => i.slug === itemSlug) ?? -1;
  const item = group?.items[itemIndex];
  if (!group || !item) return undefined;

  const o = PRODUCT_OVERRIDES[`${categorySlug}/${itemSlug}`] ?? {};
  const name = o.name ?? item.name;
  const id = `EMF-${(catIndex + 1) * 1000 + cat.groups.indexOf(group) * 100 + itemIndex + 1}`;

  return {
    id,
    slug: item.slug,
    categorySlug: cat.slug,
    categoryName: cat.name,
    groupName: group.name,
    name,
    art: item.art,
    color: item.color,
    summary: (o.summary ?? template.summary).replace("{name}", name),
    badges: o.badges ?? [],
    unitPrice: o.price ?? template.defaultPrice,
    unitLabel: o.unitLabel ?? template.unitLabel,
    tiers: o.tiers ?? template.tiers,
    options: o.options ?? template.options,
    highlights: o.highlights ?? template.highlights,
    storyTitle: o.storyTitle ?? template.storyTitle,
    story: o.story ?? template.story,
    specs: [
      { label: "Product ID", value: id },
      { label: "Type", value: item.name },
      { label: "Category", value: `${cat.name}, ${group.name.toLowerCase()}` },
      ...(o.specs ?? template.specs),
      { label: "Turnaround", value: o.turnaround ?? template.turnaround },
    ],
    turnaround: o.turnaround ?? template.turnaround,
    ...(o.customSize ? { customSize: o.customSize } : {}),
  };
}

/* Other items in the same group with their starting price, for the related products row */
export function relatedItems(product: Product) {
  const cat = CATEGORIES.find((c) => c.slug === product.categorySlug);
  const group = cat?.groups.find((g) => g.name === product.groupName);
  return (group?.items ?? [])
    .filter((i) => i.slug !== product.slug)
    .map((i) => ({ ...i, price: startingPrice(product.categorySlug, i.slug) }));
}

/* Price for one unit before options and quantity discounts */
export const startingPrice = (categorySlug: string, itemSlug: string) =>
  PRODUCT_OVERRIDES[`${categorySlug}/${itemSlug}`]?.price ?? PRODUCT_TEMPLATES[categorySlug]?.defaultPrice ?? 0;

/* What a favourites button saves for a shop item (id "category/item", as FavouriteItem.id expects) */
export const toFavourite = (cat: Pick<Category, "slug" | "name">, item: ShopItem): FavouriteItem => ({
  id: `${cat.slug}/${item.slug}`,
  href: productHref({ categorySlug: cat.slug, slug: item.slug }),
  name: item.name,
  categoryName: cat.name,
  art: item.art,
  color: item.color,
  price: item.price,
});

/* A product's web address. While its type (menu item) holds one product it is /shop/{category}/{product};
   once the type holds two or more, /shop/{category}/{type} lists them and the product moves under it. */
export const productHref = ({ categorySlug, slug, typeSlug, typeCount }: ProductLinkInput) =>
  typeSlug && (typeCount ?? 0) >= 2 ? `/shop/${categorySlug}/${typeSlug}/${slug}` : `/shop/${categorySlug}/${slug}`;
