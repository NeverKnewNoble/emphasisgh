import { after } from "next/server";
import { z } from "zod";
import { findOrderByNumber, insertOrderEvent } from "@/db/queries/orders";
import { formatCedi } from "@/utils/format";
import { notFound } from "../../../../_lib/errors";
import { body, handle } from "../../../../_lib/http";
import { paymentLink } from "../../../../_lib/notify";
import { startPaystackPayment } from "../../../../_lib/orders";
import { staffActor, whatsappLink } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/admin/orders/[number]/payment-link">;

/* email: for an order placed without one (Paystack requires an email) */
const input = z.object({ email: z.string().trim().toLowerCase().email().max(200).optional() });

/*
  POST /api/admin/orders/[number]/payment-link: starts a Paystack payment for the order,
  emails the link to the customer (if they gave an email) and returns a WhatsApp link
  with it typed out for staff to send.
*/
export const POST = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  const { email } = await body(req, input);
  const found = await findOrderByNumber(number.toUpperCase());
  if (!found) throw notFound("That order");

  const { reference, authorizationUrl, order } = await startPaystackPayment(found.id, email);
  await insertOrderEvent({
    orderId: order.id,
    status: order.status,
    ...staffActor(viewer),
    note: `Payment link created (${reference})${order.customerEmail ? " and emailed to the customer" : ""}.`,
  });
  after(() => paymentLink(order, authorizationUrl));

  const firstName = order.customerName.trim().split(/\s+/)[0];
  const text = `Hello ${firstName}, your artwork for order ${order.number} is confirmed. The total is ${formatCedi(order.total)}. You can pay with MoMo or card here: ${authorizationUrl}`;
  return { reference, authorizationUrl, whatsappUrl: whatsappLink(order.customerPhone, text) };
});
