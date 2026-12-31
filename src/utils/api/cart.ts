import type { CartItemRow } from "@/types/db";
import type { LineInput, PricedLine } from "@/types/api/pricing";
import { READY_COLOR_KEY } from "@/utils/readyItems";

/* a stored cart row as the line the shopper sent */
export function rowToInput(row: CartItemRow): LineInput | null {
  if (row.kind === "product")
    return row.productId
      ? { kind: "product", productId: row.productId, selection: row.selection, quantity: row.quantity, fileIds: row.fileIds }
      : null;
  return row.readyItemId
    ? {
        kind: "ready",
        readyItemId: row.readyItemId,
        sizeId: row.readySizeId ?? undefined,
        /* the colour is kept in selection as { color: id } (cart_items has no colour column) */
        colorId: row.selection[READY_COLOR_KEY] || undefined,
        quantity: row.quantity,
      }
    : null;
}

/* a priced line as a cart_items insert (the quantity is added to an existing line with the same key) */
export const toCartRow = (userId: string, p: Extract<PricedLine, { ok: true }>, qty: number) => ({
  userId,
  lineKey: p.key,
  kind: p.kind,
  productId: p.productId,
  readyItemId: p.readyItemId,
  readySizeId: p.readySizeId,
  selection: p.selection,
  quantity: qty,
  fileIds: p.fileIds,
});
