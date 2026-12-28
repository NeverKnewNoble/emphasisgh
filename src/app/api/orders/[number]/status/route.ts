import { z } from "zod";
import { findOrderByNumber } from "@/db/queries/orders";
import { notFound } from "../../../_lib/errors";
import { clientIp, handle, query, rateLimit } from "../../../_lib/http";
import { phoneMatches, viewerCanSee } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/orders/[number]/status">;

const input = z.object({ phone: z.string().trim().max(30).optional() });

/* GET /api/orders/[number]/status?phone=: polled by the confirmation page while payment is pending */
export const GET = handle<Ctx, "public">("public", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  rateLimit(`order-status:${clientIp(req)}`, 120, 10 * 60 * 1000);
  const { phone } = query(req, input);
  const order = await findOrderByNumber(number.toUpperCase());
  if (!order || !(viewerCanSee(order, viewer) || phoneMatches(order, phone))) throw notFound("That order");
  return { number: order.number, status: order.status, paymentStatus: order.paymentStatus };
});
