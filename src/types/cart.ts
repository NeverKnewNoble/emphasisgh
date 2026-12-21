import type { ArtKind } from "./art";
import type { DeliveryOption, QuantityTier } from "./product";

export interface CartLineOption {
  label: string;
  value: string;
}

export interface CartLine {
  /* product id + chosen options, so the same product with different options is a separate line */
  id: string;
  productId: string;
  href: string;
  name: string;
  art: ArtKind;
  color?: string;
  options: CartLineOption[];
  quantity: number;
  /* unit price with options, before the quantity discount */
  basePrice: number;
  tiers: QuantityTier[];
  unitLabel: string;
  /* smallest quantity that can be ordered */
  minQuantity: number;
  /* photo of a ready-made item; printed products show their drawing */
  image?: string;
  /* design files picked on the product page. Only their details are kept: the files stay on the device until upload is connected */
  files?: DesignFileInfo[];
}

export interface DesignFileInfo {
  name: string;
  type: string;
  size: number;
}

export interface CartViewProps {
  delivery: DeliveryOption[];
  /* WhatsApp number in international format, digits only */
  whatsapp: string;
}

export interface CartLineProps {
  line: CartLine;
}
