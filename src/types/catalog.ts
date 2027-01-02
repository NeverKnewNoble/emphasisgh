import type { ArtKind } from "./art";

/* Catalogue structure: category → groups → items,
   e.g. Clothing & bags → Clothing → T-shirts */

export interface CatalogItem {
  slug: string;
  name: string;
  art: ArtKind;
  color?: string;
  /* main uploaded photo; the drawing shows without one */
  image?: string;
}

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
  /* page banner set in the admin: picture address and "#rrggbb" */
  bannerImage?: string;
  bannerColor?: string;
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
