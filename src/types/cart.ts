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
}

export interface CartViewProps {
  delivery: DeliveryOption[];
  /* WhatsApp number in international format, digits only */
  whatsapp: string;
}

export interface CartLineProps {
  line: CartLine;
}
