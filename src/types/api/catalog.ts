import type { findCategoryWithProducts, findProductByPath } from "@/db/queries/catalog";
import type { listMenuCategories } from "@/db/queries/catalog-routes";
import type { findTypePage } from "@/db/queries/product-types";
import type { ArtKind } from "@/types/art";

/* Row shapes the public catalogue mappers (utils/api/catalog.ts) take. */

export type ProductWithRelations = NonNullable<Awaited<ReturnType<typeof findProductByPath>>>;

export interface FavouriteSource {
  slug: string;
  name: string;
  art: ArtKind;
  color: string | null;
  unitPrice: number;
  category: { slug: string; name: string };
  /* its menu item; with 2+ published products the link goes under the type's address */
  type?: { slug: string; publishedCount: number } | null;
}

/* a published product as a group's menu item is built from it */
export interface ItemProductRow {
  slug: string;
  name: string;
  art: ArtKind;
  color: string | null;
  unitPrice: number;
  unitLabel: string;
  position: number;
  images: { url: string }[];
}

/* a group with its types and untyped products (db/queries/catalog.ts groupItemsWith) → utils/catalog.ts groupItems */
export interface ItemsGroupRow {
  types: { slug: string; name: string; picture: string | null; position: number; products: ItemProductRow[] }[];
  products: ItemProductRow[];
}

export type MenuCategory = Awaited<ReturnType<typeof listMenuCategories>>[number];

/* a category with its groups and each group's published products (utils/catalog.ts toShopCategory) */
export type CategoryWithProducts = NonNullable<Awaited<ReturnType<typeof findCategoryWithProducts>>>;

/* a type with its category, group and published products (_lib/catalog.ts getProductTypePage) */
export type TypePageRow = NonNullable<Awaited<ReturnType<typeof findTypePage>>>;
