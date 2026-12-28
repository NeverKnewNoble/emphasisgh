import { z } from "zod";
import { findOrderByNumber, insertOrderEvent } from "@/db/queries/orders";
import { notFound } from "../../../../_lib/errors";
import { body, handle } from "../../../../_lib/http";
import { adminOrderByNumber } from "../../../../_lib/orders";
import { staffActor } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/admin/orders/[number]/notes">;

const input = z.object({ note: z.string().trim().min(1, "Write a note").max(1000) });

/* POST /api/admin/orders/[number]/notes { note }: a history entry at the current status */
export const POST = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  const { note } = await body(req, input);
  const order = await findOrderByNumber(number.toUpperCase());
  if (!order) throw notFound("That order");
  await insertOrderEvent({ orderId: order.id, status: order.status, ...staffActor(viewer), note });
  return adminOrderByNumber(order.number);
});
