import type { ArtKind } from "./art";
import type { Product } from "./product";

/* Catalogue structure: category → groups → items,
   e.g. Clothing & bags → Clothing → T-shirts */

/* A menu item in a group. From the database it is a product type (ProductType); `count` is how
   many published products it holds: 2+ means /shop/{category}/{slug} lists them. */
export interface CatalogItem {
  slug: string;
  name: string;
  art: ArtKind;
  color?: string;
  count?: number;
  /* uploaded type picture, or the first product's photo */
  picture?: string;
  /* lowest starting price of its products */
  fromPrice?: number;
}

/* What a product link needs (productHref in utils/product.ts) */
export interface ProductLinkInput {
  categorySlug: string;
  slug: string;
  typeSlug?: string;
  /* published products in its type; 2+ puts the product under the type's address */
  typeCount?: number;
}

/* A menu item with two or more products: its list page, /shop/{category}/{slug} */
export interface ProductType {
  id: string;
  slug: string;
  name: string;
  intro: string;
  picture?: string;
  categorySlug: string;
  categoryName: string;
  groupSlug?: string;
  groupName?: string;
  products: ProductTypeCard[];
}

/* One product on a type's list page */
export interface ProductTypeCard {
  slug: string;
  name: string;
  summary: string;
  art: ArtKind;
  color?: string;
  image?: string;
  price: number;
  href: string;
}

/* What /shop/{category}/{item} shows (_lib/catalog.ts resolveShopItem) */
export type ShopItemResolution =
  | { kind: "type"; type: ProductType }
  | { kind: "product"; product: Product & { images: string[] } };

export interface CatalogGroup {
  slug: string;
  name: string;
  items: CatalogItem[];
  /* label for the last link in the sidebar list, e.g. "Shop all clothing" */
  allLabel: string;
}

/* One of the large tiles in a category page header */
export interface CategoryHighlight {
  art: ArtKind;
  color?: string;
  tone: string;
}

export interface Category {
  slug: string;
  name: string;
  /* longer title for the page heading */
  title: string;
  intro: string;
  highlights: CategoryHighlight[];
  groups: CatalogGroup[];
}

export type CategoryPageParams = PageProps<"/shop/[category]">["params"];

export interface CategoryContentProps {
  params: CategoryPageParams;
}

export interface CategoryNavProps {
  cat: Category;
}

/* ---------- shop pages read from the database (_lib/catalog.ts listShopCategories) ---------- */

/* A product card on the shop pages: the catalogue item plus its starting price */
export interface ShopItem extends CatalogItem {
  /* price for one unit before options and quantity discounts */
  price: number;
  unitLabel: string;
}

export interface ShopGroup extends Omit<CatalogGroup, "items"> {
  items: ShopItem[];
}

/* A visible category with its groups and published products; fits wherever a Category does */
export interface ShopCategory extends Omit<Category, "groups"> {
  groups: ShopGroup[];
}
