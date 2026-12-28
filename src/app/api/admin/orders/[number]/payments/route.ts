import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { findOrderByNumber, insertOrderEvent, lockOrder, updateOrder } from "@/db/queries/orders";
import { paymentReferenceExists } from "@/db/queries/orders-routes";
import { insertPayment } from "@/db/queries/payments";
import { formatCedi } from "@/utils/format";
import { conflict, notFound, unprocessable } from "../../../../_lib/errors";
import { body, handle } from "../../../../_lib/http";
import { adminOrderByNumber } from "../../../../_lib/orders";
import { METHOD_LABEL, staffActor } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/admin/orders/[number]/payments">;

const input = z.object({
  method: z.enum(["momo", "card", "cash"]),
  /* defaults to the order total */
  amount: z.number().positive("Enter an amount").multipleOf(0.01).optional(),
  /* e.g. a MoMo transaction id; "MANUAL-…" when left out */
  reference: z.string().trim().min(3).max(100).optional(),
  status: z.enum(["paid", "refunded"]).default("paid"),
});

/* POST /api/admin/orders/[number]/payments: "Mark as paid" (or a refund) recorded by staff */
export const POST = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  const { method, amount, reference, status } = await body(req, input);
  const found = await findOrderByNumber(number.toUpperCase());
  if (!found) throw notFound("That order");

  await db.transaction(async (tx) => {
    const order = await lockOrder(found.id, tx);
    if (status === "paid" && order.paymentStatus === "paid") throw conflict("This order is already marked as paid.");
    if (status === "refunded" && order.paymentStatus !== "paid")
      throw unprocessable("Only a paid order can be refunded.");
    const value = amount ?? order.total;
    if (status === "refunded" && value > order.total)
      throw unprocessable("A refund can't be more than the order total.", { amount: "Too much" });

    const ref = reference ?? `MANUAL-${order.number}-${randomBytes(3).toString("hex").toUpperCase()}`;
    if (await paymentReferenceExists(ref, tx))
      throw conflict("That payment reference is already recorded.", { reference: "Already used" });

    await insertPayment(
      {
        orderId: order.id,
        provider: "manual",
        method,
        reference: ref,
        amount: value,
        status,
        paidAt: new Date(),
        recordedBy: viewer.id,
      },
      tx,
    );
    await updateOrder(order.id, { paymentStatus: status }, tx);
    const short = value < order.total ? ` (order total ${formatCedi(order.total)})` : "";
    await insertOrderEvent(
      {
        orderId: order.id,
        status: order.status,
        ...staffActor(viewer),
        note:
          status === "paid"
            ? `Payment of ${formatCedi(value)} recorded as received (${METHOD_LABEL[method]})${short}. Ref ${ref}.`
            : `Refund of ${formatCedi(value)} recorded (${METHOD_LABEL[method]}). Ref ${ref}.`,
      },
      tx,
    );
  });

  return adminOrderByNumber(found.number);
});
