import { z } from "zod";
import { findOrderByNumber } from "@/db/queries/orders";
import { notFound } from "../../../_lib/errors";
import { body, clientIp, handle, rateLimit } from "../../../_lib/http";
import { startPaystackPayment } from "../../../_lib/orders";
import { phoneMatches, viewerCanSee } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/orders/[number]/pay">;

const input = z.object({
  phone: z.string().trim().max(30).optional(),
  /* only needed when the order has no email (Paystack requires one) */
  email: z.string().trim().toLowerCase().email().max(200).optional(),
});

/*
  POST /api/orders/[number]/pay: a new Paystack attempt for an unpaid order.
  Guests prove it's theirs with the phone on the order; the signed-in owner needn't.
*/
export const POST = handle<Ctx, "public">("public", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  rateLimit(`pay:${clientIp(req)}`, 10, 60 * 60 * 1000);
  const { phone, email } = await body(req, input);
  const order = await findOrderByNumber(number.toUpperCase());
  /* the same 404 for "no such order" and "wrong phone", so numbers can't be probed */
  if (!order || !(viewerCanSee(order, viewer) || phoneMatches(order, phone))) throw notFound("That order");
  const { reference, authorizationUrl } = await startPaystackPayment(order.id, email ?? viewer?.email);
  return { reference, authorizationUrl };
});
