import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { findOrderByNumber, insertOrderEvent, lockOrder, updateOrder } from "@/db/queries/orders";
import { STATUS_LABELS } from "@/utils/adminOrders";
import { conflict, notFound } from "../../../../_lib/errors";
import { body, handle } from "../../../../_lib/http";
import { orderStatusChanged } from "../../../../_lib/notify";
import { adminOrderByNumber } from "../../../../_lib/orders";
import { canMove, isForwardMove, staffActor } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/admin/orders/[number]/status">;

const input = z.object({
  status: z.enum(["new", "proof", "printing", "ready", "completed", "cancelled"]),
  note: z.string().trim().max(1000).optional(),
});

/* POST /api/admin/orders/[number]/status { status, note? }: 409 if the move isn't allowed */
export const POST = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  const { status, note } = await body(req, input);
  const found = await findOrderByNumber(number.toUpperCase());
  if (!found) throw notFound("That order");

  const { order, from } = await db.transaction(async (tx) => {
    const current = await lockOrder(found.id, tx);
    const from = current.status;
    if (!canMove(from, status, viewer.role)) {
      const reopen = from === "completed" || from === "cancelled";
      throw conflict(
        from === status
          ? `This order is already ${STATUS_LABELS[status].toLowerCase()}.`
          : reopen
            ? "Only the owner can reopen a completed or cancelled order."
            : `An order can't go from ${STATUS_LABELS[from]} to ${STATUS_LABELS[status]}. Move it forward, or back one step.`,
      );
    }
    const order = await updateOrder(current.id, { status }, tx);
    const actor = staffActor(viewer);
    await insertOrderEvent({ orderId: order.id, status, ...actor, note: note || null }, tx);
    if (status === "cancelled" && current.paymentStatus === "paid") {
      await insertOrderEvent(
        { orderId: order.id, status, ...actor, note: "This order was paid: a refund is needed. Record it under Payment once it's sent." },
        tx,
      );
    }
    return { order, from };
  });

  if (isForwardMove(from, status)) after(() => orderStatusChanged(order, status));
  return adminOrderByNumber(order.number);
});
