import { db } from "@/db";
import { upsertCartItem } from "@/db/queries/shopping";
import { cartLinesInput, loadCart } from "../../_lib/cart";
import { toCartRow } from "@/utils/api/cart";
import { body, handle } from "../../_lib/http";
import { priceLine } from "../../_lib/pricing";

/*
  POST /api/cart/merge { lines }: called once after sign-in with the device cart.
  Valid lines are added (same line adds to the quantity); the rest come back in problems.
  → { lines, subtotal, dropped, problems: { index, message }[] }
*/
export const POST = handle("user", async (req, _ctx, viewer) => {
  const { lines } = await body(req, cartLinesInput);
  const problems: { index: number; message: string }[] = [];
  await db.transaction(async (tx) => {
    for (const [index, input] of lines.entries()) {
      const priced = await priceLine(input, { viewerId: viewer.id, tx });
      if (!priced.ok) problems.push({ index, message: priced.message });
      else await upsertCartItem(toCartRow(viewer.id, priced, input.quantity), tx);
    }
  });
  return { ...(await loadCart(viewer.id)), problems };
});
