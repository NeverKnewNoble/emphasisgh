import type { findProductById } from "@/db/queries/catalog";
import type { PromoCodeRow, Tx } from "@/types/db";
import type { CartLine } from "@/types/cart";
import type { Selection } from "@/types/product";

/* ---------- line input (what the browser sends; see app/api/_lib/cart.ts for the zod schema) ---------- */

export type LineInput =
  | { kind: "product"; productId: string; selection: Selection; quantity: number; fileIds?: string[] }
  | { kind: "ready"; readyItemId: string; sizeId?: string; colorId?: string; quantity: number };

export interface LineSnapshot {
  productCode: string | null;
  image: string | null;
  basePrice: number;
  tierDiscount: number;
  unitPrice: number;
  lineTotal: number;
}

export type PricedLine =
  | {
      ok: true;
      /* cart_items.line_key: product id + chosen options, or ready item + size */
      key: string;
      kind: "product" | "ready";
      productId: string | null;
      readyItemId: string | null;
      readySizeId: string | null;
      /* only keys the product has, and only choices that exist */
      selection: Selection;
      fileIds: string[];
      line: CartLine;
      snapshot: LineSnapshot;
    }
  | { ok: false; message: string; name?: string; gone?: boolean };

/* A product row with its category, group, images and variations, as findProductById returns it */
export type ProductWithRelations = NonNullable<Awaited<ReturnType<typeof findProductById>>>;

export interface PriceOptions {
  /* the signed-in shopper, for the design-file ownership check */
  viewerId?: string | null;
  tx?: Tx;
}

export type PromoResult =
  | { ok: true; promo: PromoCodeRow; discount: number; label: string }
  | { ok: false; reason: string };
