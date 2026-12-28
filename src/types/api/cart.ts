import type { z } from "zod";
import type { cartLineInput } from "@/app/api/_lib/cart";
import type { CartLine } from "@/types/cart";

/* what the browser sends for a line; nothing about price */
export type CartLineInput = z.infer<typeof cartLineInput>;

export interface CartProblem {
  name?: string;
  message: string;
}

/* What GET /api/cart and the other cart routes return. Lines on the signed-in cart use the
   cart_items id as `id`, so the browser can PATCH or DELETE /api/cart/items/[id] with it. */
export interface CartView {
  lines: CartLine[];
  subtotal: number;
  /* lines dropped on this read because they can no longer be bought; reported once */
  dropped: CartProblem[];
}
