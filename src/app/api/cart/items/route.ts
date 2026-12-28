import { addToServerCart, cartLineInput, loadCart } from "../../_lib/cart";
import { body, handle } from "../../_lib/http";

/* POST /api/cart/items: add a line (same product + options adds to its quantity) → the cart */
export const POST = handle("user", async (req, _ctx, viewer) => {
  const input = await body(req, cartLineInput);
  await addToServerCart(viewer.id, input);
  return loadCart(viewer.id);
});
