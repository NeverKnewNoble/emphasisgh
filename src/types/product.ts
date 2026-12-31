import type { ArtKind } from "./art";

/* How a set of choices is shown on the product page.
   swatch: colour dots; pill: boxed labels (sizes); card: boxes with a description;
   shape: boxes with the shape's outline (sticker shapes); material: boxes with a sample picture (sticker materials);
   select: a dropdown, for long lists such as banner sizes */
export type OptionDisplay = "swatch" | "pill" | "card" | "shape" | "material" | "select";

/* Width and height in inches, landscape way round (width ≥ height) */
export interface PrintSize {
  w: number;
  h: number;
}

/* Units a shopper types a custom size in */
export type SizeUnit = "ft" | "in" | "cm";

/*
  Lets shoppers type their own width and height (products.custom_size). Sizes are in `unit`,
  landscape way round (W is the long side). The product price covers the smallest size;
  each square unit above it adds `rate` cedis.
*/
export interface CustomSize {
  unit: SizeUnit;
  rate: number;
  minW: number;
  minH: number;
  maxW: number;
  maxH: number;
}

export interface OptionChoice {
  id: string;
  label: string;
  /* short explanation shown under the label on "card" options */
  detail?: string;
  /* colour for "swatch" options; also recolours the product drawing */
  hex?: string;
  /* added to the unit price when chosen */
  priceDelta?: number;
  /* multiplies the unit price when chosen, e.g. 1.6 for double-sided printing */
  priceFactor?: number;
  /* marked with a "Recommended" tag */
  recommended?: boolean;
  /* print size: the label is written from it in cm and inches, turned round when the
     shopper picks a vertical orientation */
  size?: PrintSize;
}

export interface OptionGroup {
  id: string;
  label: string;
  display: OptionDisplay;
  choices: OptionChoice[];
  /* starts with nothing chosen: the shopper must pick before buying */
  required?: boolean;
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
  /* the menu item it is listed under; with typeCount 2+ its address is /shop/{category}/{typeSlug}/{slug} */
  typeSlug?: string;
  typeName?: string;
  typeCount?: number;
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
  /* set when shoppers may type their own size */
  customSize?: CustomSize;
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
  /* lets shoppers type their own size (see CustomSize) */
  customSize?: CustomSize;
};

export type ProductPageParams = PageProps<"/shop/[category]/[item]">["params"];

export interface ProductContentProps {
  params: ProductPageParams;
}

export interface ProductConfiguratorProps {
  product: Product;
  delivery: DeliveryOption[];
  /* the product's own address (productHref), saved with cart lines and favourites */
  href: string;
}

/* Selected choice id per option group id */
export type Selection = Record<string, string>;

export interface OptionFieldProps {
  group: OptionGroup;
  value: string;
  onChange: (choiceId: string) => void;
  /* the other choices made, so size labels follow the orientation */
  selection: Selection;
  /* keeps the group name for screen readers only, when SizeField shows it above its switch */
  hideLabel?: boolean;
}

/* The size option with a "Standard sizes | Custom size" switch, for products that take custom sizes */
export interface SizeFieldProps {
  product: Product;
  /* the product's size option; missing when the product comes in one standard size */
  group?: OptionGroup;
  /* selection[sizeKey(product)]: a choice id, or "custom:…" while a custom size is being typed */
  value: string | undefined;
  onChange: (value: string) => void;
  selection: Selection;
  /* set after the shopper tried to buy with an unfinished custom size, so its message shows */
  checked: boolean;
}

/* The size option split into one number box per size, e.g. S × 2, M × 20, L × 5 (clothing) */
/* One size box in the "Size and quantity" grid (SizeQuantityGrid) */
export interface SizeQuantityOption {
  id: string;
  label: string;
  /* small note under the box, e.g. "+GH₵ 5" */
  note?: string;
  disabled?: boolean;
}

export interface SizeQuantityGridProps {
  /* base for the boxes' ids; the first box is `${id}-first` so an error can focus it */
  id: string;
  sizes: SizeQuantityOption[];
  /* how many of each size, by size id; 0 or missing = none */
  values: Record<string, number>;
  onChange: (values: Record<string, number>) => void;
  /* plural word for the total line, e.g. "shirts" */
  unit?: string;
  label?: string;
  error?: string;
}

/* A design file picked on the product page, with a preview address for pictures and videos */
export interface PickedFile {
  id: string;
  file: File;
  url: string;
  /* set once the file has finished uploading (uploads row id, sent as the cart line's fileIds) */
  uploadId?: string;
  /* set when the upload failed */
  uploadError?: string;
}

export interface DesignUploadProps {
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  title: string;
  hint: string;
}

/* one picked file in DesignUpload: uploads itself and reports the result */
export interface DesignFileTileProps {
  file: PickedFile;
  onUploaded: (pickedId: string, result: { uploadId?: string; uploadError?: string }) => void;
  onRemove: (pickedId: string) => void;
}

export interface ShapeIconProps {
  shape: string;
}

export interface MaterialSampleProps {
  material: string;
}

export interface StickerPreviewProps {
  shape: string;
  /* the chosen size's label, e.g. "7.5cm": the width shown on the picture */
  size: string;
  material: string;
}

/* Material looks: surface fill, edge and how strongly the sheen shows */
export type Look = { fill: string; stroke: string; dash?: string; sheen: number };

export interface GradientsProps {
  uid: string;
}

export interface PresetFromUrlProps {
  product: ProductConfiguratorProps["product"];
  /* qty: the ?qty= number, used with a single clothing size */
  /* `replace`: the cart line being changed (?replace=), swapped for the new one when it is added */
  onPreset: (s: Selection, qty?: number, replace?: string) => void;
}
