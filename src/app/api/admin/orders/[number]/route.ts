import { z } from "zod";
import { db } from "@/db";
import { findOrderByNumber, insertOrderEvent, lockOrder, updateOrder } from "@/db/queries/orders";
import { notFound } from "../../../_lib/errors";
import { body, handle } from "../../../_lib/http";
import { adminOrderByNumber } from "../../../_lib/orders";
import { staffActor } from "@/utils/api/orders";

type Ctx = RouteContext<"/api/admin/orders/[number]">;

/* GET /api/admin/orders/[number]: AdminOrder with files, history and payments */
export const GET = handle<Ctx, "staff">("staff", async (_req, ctx) => {
  const { number } = await ctx.params;
  return adminOrderByNumber(number.toUpperCase());
});

const input = z.object({
  /* expected ready or delivery date; null clears it */
  dueOn: z.iso.date("Enter a date like 2026-12-24").nullable().optional(),
});

/* PATCH /api/admin/orders/[number] { dueOn? } */
export const PATCH = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const { number } = await ctx.params;
  const { dueOn } = await body(req, input);
  const found = await findOrderByNumber(number.toUpperCase());
  if (!found) throw notFound("That order");
  if (dueOn !== undefined) {
    await db.transaction(async (tx) => {
      const order = await lockOrder(found.id, tx);
      if ((order.dueOn ?? null) === dueOn) return;
      await updateOrder(order.id, { dueOn }, tx);
      await insertOrderEvent(
        { orderId: order.id, status: order.status, ...staffActor(viewer), note: dueOn ? `Due date set to ${dueOn}.` : "Due date cleared." },
        tx,
      );
    });
  }
  return adminOrderByNumber(found.number);
});
