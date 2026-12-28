import { findOrderByNumber } from "@/db/queries/orders";
import { notFound } from "../../../_lib/errors";
import { handle } from "../../../_lib/http";
import { toCustomerOrder } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/account/orders/[number]">;

/* GET /api/account/orders/[number]: one of the shopper's own orders; 404 for anyone else's */
export const GET = handle<Ctx, "user">("user", async (_req, ctx, viewer) => {
  const { number } = await ctx.params;
  const order = await findOrderByNumber(number.toUpperCase());
  if (!order || order.userId !== viewer.id) throw notFound("That order");
  return toCustomerOrder(order);
});
