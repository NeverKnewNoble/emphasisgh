import type { findCategoryWithProducts, findProductByPath } from "@/db/queries/catalog";
import type { listMenuCategories } from "@/db/queries/catalog-routes";
import type { ArtKind } from "@/types/art";

/* Row shapes the public catalogue mappers (utils/api/catalog.ts) take. */

export type ProductWithRelations = NonNullable<Awaited<ReturnType<typeof findProductByPath>>>;

export interface FavouriteSource {
  slug: string;
  name: string;
  art: ArtKind;
  color: string | null;
  unitPrice: number;
  /* the first uploaded photo, when the query loads it */
  images?: { url: string }[];
  category: { slug: string; name: string };
}

export type MenuCategory = Awaited<ReturnType<typeof listMenuCategories>>[number];

/* a category with its groups and each group's published products (utils/catalog.ts toShopCategory) */
export type CategoryWithProducts = NonNullable<Awaited<ReturnType<typeof findCategoryWithProducts>>>;
