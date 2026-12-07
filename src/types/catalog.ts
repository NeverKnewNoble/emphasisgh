import type { ArtKind } from "./art";

/* Catalogue structure: category → groups → items,
   e.g. Clothing & bags → Clothing → T-shirts */

export interface CatalogItem {
  slug: string;
  name: string;
  art: ArtKind;
  color?: string;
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
  groups: CatalogGroup[];
}

export type CategoryPageParams = PageProps<"/shop/[category]">["params"];

export interface CategoryContentProps {
  params: CategoryPageParams;
}

export interface CategoryNavProps {
  cat: Category;
}
