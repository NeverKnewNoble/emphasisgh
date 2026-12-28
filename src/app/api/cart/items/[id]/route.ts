import { findCartRow } from "@/db/queries/checkout-routes";
import { deleteCartItem, setCartItemQuantity } from "@/db/queries/shopping";
import { loadCart, quantityInput } from "../../../_lib/cart";
import { rowToInput } from "@/utils/api/cart";
import { notFound, unprocessable } from "../../../_lib/errors";
import { body, handle } from "../../../_lib/http";
import { priceLine } from "../../../_lib/pricing";
import { isUuid } from "@/utils/api/pricing";

type Ctx = RouteContext<"/api/cart/items/[id]">;

async function ownRow(userId: string, ctx: Ctx) {
  const { id } = await ctx.params;
  const row = isUuid(id) ? await findCartRow(userId, id) : undefined;
  if (!row) throw notFound("That cart item");
  return row;
}

/* PATCH /api/cart/items/[id] { quantity }: not below the product's smallest order → the cart */
export const PATCH = handle<Ctx, "user">("user", async (req, ctx, viewer) => {
  const { quantity } = await body(req, quantityInput);
  const row = await ownRow(viewer.id, ctx);
  const input = rowToInput(row);
  const priced = input ? await priceLine({ ...input, quantity }, { viewerId: viewer.id }) : null;
  if (!priced?.ok) throw unprocessable(priced?.message ?? "This item is no longer available.", { quantity: priced?.message ?? "" });
  await setCartItemQuantity(viewer.id, row.id, quantity);
  return loadCart(viewer.id);
});

/* DELETE /api/cart/items/[id] → the cart */
export const DELETE = handle<Ctx, "user">("user", async (_req, ctx, viewer) => {
  const row = await ownRow(viewer.id, ctx);
  await deleteCartItem(viewer.id, row.id);
  return loadCart(viewer.id);
});
