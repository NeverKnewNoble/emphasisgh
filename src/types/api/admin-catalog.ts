import type { z } from "zod";
import type {
  categoryInput,
  categoryPatch,
  choiceInput,
  productInput,
  productPatch,
  variationInput,
  variationPatch,
} from "@/app/api/_lib/admin-catalog";
import type { ProductRow } from "@/types/db";
import type { AdminCategory, AdminCategoryGroup, AdminProduct, VariationSet } from "@/types/admin";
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

export type PictureKind = "product_image" | "product_video" | "category_image";

export type ProductForAdmin = ProductRow & {
  category: { slug: string; name: string };
  group: { slug: string; name: string } | null;
  variations: { setId: string }[];
};

export type AdminProductDetail = AdminProduct & {
  groupSlug?: string;
  minQuantity: number;
  photos: { url: string; alt: string }[];
  video?: string;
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
};

export type AdminVariationSet = VariationSet & { key: string };
