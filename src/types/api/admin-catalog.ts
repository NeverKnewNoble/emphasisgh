import type { z } from "zod";
import type {
  categoryInput,
  categoryPatch,
  choiceInput,
  productInput,
  productPatch,
  productTypeInput,
  productTypePatch,
  variationInput,
  variationPatch,
} from "@/app/api/_lib/admin-catalog";
import type { ProductRow, ProductTypeRow } from "@/types/db";
import type { AdminCategory, AdminCategoryGroup, AdminProduct, AdminProductType, VariationSet } from "@/types/admin";
import type { CategoryHighlight } from "@/types/catalog";
import type { Spec, StorySection } from "@/types/product";

/* Admin product, category and variation route bodies and responses. */

export type ProductInput = z.infer<typeof productInput>;
export type ProductPatch = z.infer<typeof productPatch>;
export type CategoryInput = z.infer<typeof categoryInput>;
export type CategoryPatch = z.infer<typeof categoryPatch>;
export type VariationInput = z.infer<typeof variationInput>;
export type VariationPatch = z.infer<typeof variationPatch>;
export type ChoiceIn = z.infer<typeof choiceInput>;
export type ProductTypeInputOut = z.infer<typeof productTypeInput>;

export type PictureKind = "product_image" | "category_image";

export type ProductForAdmin = ProductRow & {
  category: { slug: string; name: string };
  group: { slug: string; name: string } | null;
  type: { id: string; slug: string; name: string; publishedCount: number } | null;
  variations: { setId: string }[];
};

/* a product_types row with its counts (db/queries/product-types.ts listTypesWithCounts) */
export interface TypeWithCounts {
  type: ProductTypeRow;
  productCount: number;
  publishedCount: number;
}

export type AdminProductDetail = AdminProduct & {
  groupSlug?: string;
  minQuantity: number;
  photos: { url: string; alt: string }[];
  badges: string[];
  highlights: string[];
  storyTitle: string;
  story: StorySection[];
  specs: Spec[];
  turnaround: string;
  publishedAt?: string;
};

export type AdminCategoryDetail = AdminCategory & {
  title: string;
  imagePosition?: string;
  highlights: CategoryHighlight[];
  productCount: number;
  groups: (AdminCategoryGroup & { allLabel: string })[];
  types: AdminProductType[];
};

export type AdminVariationSet = VariationSet & { key: string };
