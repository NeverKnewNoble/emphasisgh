import { clearCart } from "@/db/queries/shopping";
import { loadCart } from "../_lib/cart";
import { handle, noContent } from "../_lib/http";

/* GET /api/cart: the signed-in cart with server prices → { lines, subtotal, dropped } */
export const GET = handle("user", async (_req, _ctx, viewer) => loadCart(viewer.id));

/* DELETE /api/cart: empty it → 204 */
export const DELETE = handle("user", async (_req, _ctx, viewer) => {
  await clearCart(viewer.id);
  return noContent();
});
