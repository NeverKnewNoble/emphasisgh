import type { ArtKind } from "./art";

/* How a set of choices is shown on the product page */
export type OptionDisplay = "swatch" | "pill" | "card";

export interface OptionChoice {
  id: string;
  label: string;
  /* short explanation shown under the label on "card" options */
  detail?: string;
  /* colour for "swatch" options; also recolours the product drawing */
  hex?: string;
  /* added to the unit price when chosen */
  priceDelta?: number;
}

export interface OptionGroup {
  id: string;
  label: string;
  display: OptionDisplay;
  choices: OptionChoice[];
}

/* Price break: order at least `qty` units and get `discount` (0–1) off */
export interface QuantityTier {
  qty: number;
  discount: number;
}

export interface StorySection {
  title: string;
  body: string;
}

export interface Spec {
  label: string;
  value: string;
}

export type DeliveryMethod = "pickup" | "accra" | "outside";

export interface DeliveryOption {
  id: DeliveryMethod;
  label: string;
  timing: string;
  /* shown to customers, e.g. "Free" or "GH₵ 30" */
  price: string;
  /* delivery charge in cedis, added at checkout */
  fee: number;
}

/* Everything the product details page needs for one item */
export interface Product {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  groupName: string;
  name: string;
  art: ArtKind;
  color?: string;
  summary: string;
  badges: string[];
  /* price for one unit before options and quantity discounts */
  unitPrice: number;
  /* singular unit, e.g. "shirt", "card" */
  unitLabel: string;
  tiers: QuantityTier[];
  options: OptionGroup[];
  highlights: string[];
  storyTitle: string;
  story: StorySection[];
  specs: Spec[];
  turnaround: string;
}

/* Per-category defaults that every item in the category starts from */
export interface ProductTemplate {
  unitLabel: string;
  defaultPrice: number;
  turnaround: string;
  tiers: QuantityTier[];
  options: OptionGroup[];
  highlights: string[];
  story: StorySection[];
  specs: Spec[];
  /* {name} is replaced with the item name */
  summary: string;
  storyTitle: string;
}

/* Item-specific details layered on top of the category template */
export type ProductOverride = Partial<Omit<ProductTemplate, "tiers">> & {
  /* full product name when the catalogue label is too short, e.g. "Classic matte business cards" */
  name?: string;
  price?: number;
  badges?: string[];
  tiers?: QuantityTier[];
};

export type ProductPageParams = PageProps<"/shop/[category]/[item]">["params"];

export interface ProductContentProps {
  params: ProductPageParams;
}

export interface ProductConfiguratorProps {
  product: Product;
  delivery: DeliveryOption[];
}

/* Selected choice id per option group id */
export type Selection = Record<string, string>;

export interface OptionFieldProps {
  group: OptionGroup;
  value: string;
  onChange: (choiceId: string) => void;
}

/* A design file picked on the product page, with a preview address for pictures and videos */
export interface PickedFile {
  id: string;
  file: File;
  url: string;
}

export interface DesignUploadProps {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  title: string;
  hint: string;
}
