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
  /* design files picked on the product page (name, type, size), shown on the line */
  files?: DesignFileInfo[];
  /* device lines only (guest cart, buy now): what the API needs to price the line again.
     productId is the product code or ready item id; utils/deviceMerge turns the line into a CartLineInput. */
  kind?: "product" | "ready";
  /* chosen choice id per option group id */
  selection?: Record<string, string>;
  /* ready-made size id */
  sizeId?: string;
  /* ready-made colour id (ReadyColor); the colour name is in options as "Colour" */
  colorId?: string;
  /* uploads ids of the design files */
  fileIds?: string[];
  /* ordered in several sizes (e.g. S × 2, L × 5): the quantity is their total and is changed on the product page */
  sizeMix?: boolean;
}

/* A cart line as the cart and checkout show it: prices are the server's, plus a note when it can't be bought */
export interface CartDisplayLine extends CartLine {
  /* "no longer available", "choose a size", … from the quote */
  problem?: string;
}

/* useCart(): the signed-in server cart, or the device cart priced by the server */
export interface UseCartResult {
  lines: CartDisplayLine[];
  /* lines that can be bought, at the server's prices */
  subtotal: number;
  count: number;
  signedIn: boolean;
  /* signed in: lines the server dropped on this read because they can no longer be bought */
  dropped: { name?: string; message: string }[];
  /* the cart or its prices failed to load */
  error: import("@/services").ApiError | null;
}

/* useCartActions(): the same calls for the server cart and the device cart */
export interface UseCartActionsResult {
  /* throws an ApiError when the server refuses the line (sold out, below the minimum, …) */
  add: (line: CartLine) => Promise<void>;
  /* a failed change rolls back and shows its own toast */
  setQuantity: (id: string, quantity: number) => void;
  /* throws an ApiError when the server refuses */
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  /* the last failed quantity change or removal */
  error: import("@/services").ApiError | null;
  isAdding: boolean;
}

/* A promo code that passed POST /api/promo-codes/check, kept on the device until checkout */
export interface SavedPromo {
  code: string;
  discount: number;
  label: string;
  /* the subtotal it was checked against: the discount is only shown for the same subtotal */
  subtotal: number;
}

export interface PromoCodeProps {
  /* the subtotal the code is checked against; left out on the empty cart */
  subtotal?: number;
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
  line: CartDisplayLine;
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
}
