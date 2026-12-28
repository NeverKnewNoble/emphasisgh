import "server-only";
import { z } from "zod";
import { db } from "@/db";
import { findOrderByNumber, insertOrderEvent, lockOrder, updateOrder } from "@/db/queries/orders";
import { countPaymentsForOrder, paymentReferenceExists } from "@/db/queries/orders-routes";
import { insertPayment, lockPaymentByReference, updatePayment } from "@/db/queries/payments";
import type { PaymentOutcome } from "@/types/api/orders";
import type { PaystackTransaction } from "@/types/api/paystack";
import { toAdminOrder } from "@/utils/api/orders";
import { toPesewas } from "@/utils/api/paystack";
import { appUrl } from "./email";
import { ApiError, conflict, notFound, unprocessable } from "./errors";
import { initializeTransaction } from "./paystack";

/* the full order for the admin detail routes, or 404 */
export async function adminOrderByNumber(number: string) {
  const o = await findOrderByNumber(number);
  if (!o) throw notFound("That order");
  return toAdminOrder(o);
}

/* ---------- payments ---------- */

const PAYSTACK_LABEL: Record<string, string> = { mobile_money: "Mobile money", card: "Card" };

/*
  Applies a verified Paystack transaction to its payment row. Shared by the callback
  and the webhook, which can arrive in either order: idempotent on payments.reference.
  Returns null when the reference isn't ours.
*/
export async function applyPaystackResult(trx: PaystackTransaction) {
  return db.transaction(async (tx) => {
    const payment = await lockPaymentByReference(trx.reference, tx);
    if (!payment) return null;
    const order = await lockOrder(payment.orderId, tx);
    const result = (outcome: PaymentOutcome) => ({ outcome, orderId: order.id, orderNumber: order.number });

    if (payment.status === "paid") return result("already-paid");
    const payload = trx as unknown as Record<string, unknown>;

    if (trx.status === "success") {
      if (trx.amount !== toPesewas(payment.amount) || trx.currency !== "GHS") {
        console.error("[payments] amount or currency mismatch", {
          reference: trx.reference,
          expected: toPesewas(payment.amount),
          got: trx.amount,
          currency: trx.currency,
        });
        await updatePayment(payment.id, { providerPayload: payload, channel: trx.channel ?? null }, tx);
        await insertOrderEvent(
          {
            orderId: order.id,
            status: order.status,
            actorName: "Paystack",
            note: `Payment ${trx.reference} did not match the order amount. Check it in the Paystack dashboard.`,
          },
          tx,
        );
        return result("mismatch");
      }
      const method = trx.channel === "card" ? "card" : trx.channel === "mobile_money" ? "momo" : payment.method;
      await updatePayment(
        payment.id,
        {
          status: "paid",
          method,
          channel: trx.channel ?? null,
          paidAt: trx.paid_at ? new Date(trx.paid_at) : new Date(),
          providerPayload: payload,
        },
        tx,
      );
      await updateOrder(order.id, { paymentStatus: "paid" }, tx);
      await insertOrderEvent(
        {
          orderId: order.id,
          status: order.status,
          actorName: "Paystack",
          note: `Payment received (${PAYSTACK_LABEL[trx.channel] ?? trx.channel ?? "Paystack"}).`,
        },
        tx,
      );
      return result("paid");
    }

    if (trx.status === "failed") {
      if (payment.status === "failed") return result("failed");
      await updatePayment(payment.id, { status: "failed", channel: trx.channel ?? null, providerPayload: payload }, tx);
      /* another attempt may already have paid it */
      if (order.paymentStatus === "pending") await updateOrder(order.id, { paymentStatus: "failed" }, tx);
      await insertOrderEvent(
        {
          orderId: order.id,
          status: order.status,
          actorName: "Paystack",
          note: `Payment failed${trx.gateway_response ? `: ${trx.gateway_response}` : ""}.`,
        },
        tx,
      );
      return result("failed");
    }

    /* abandoned, ongoing, pending: nothing final yet, the shopper can try again */
    return result("pending");
  });
}

/*
  Starts a Paystack payment for an order: refuses if it's paid or cancelled, adds a
  pending payments row for the order total, and asks Paystack for the payment page.
*/
/*
  Paystack needs an email. It uses the order's, else the one sent with the request; with
  neither it refuses with 400 on `email` (the same rule as checkout) before anything is saved.
*/
export async function startPaystackPayment(orderId: string, fallbackEmail?: string) {
  let email = "";
  const { order, reference } = await db.transaction(async (tx) => {
    const order = await lockOrder(orderId, tx);
    if (!order) throw notFound("That order");
    email = order.customerEmail || fallbackEmail || "";
    if (!email)
      throw new ApiError("VALIDATION", "Add an email address to pay online.", {
        email: "Paystack sends the receipt to this address",
      });
    if (order.paymentStatus === "paid") throw conflict("This order is already paid.");
    if (order.paymentStatus === "refunded") throw conflict("This order was refunded. Please contact the studio.");
    if (order.status === "cancelled") throw unprocessable("This order was cancelled, so it can't be paid.");

    let n = (await countPaymentsForOrder(order.id, tx)) + 1;
    while (await paymentReferenceExists(`${order.number}-${n}`, tx)) n++;
    const reference = `${order.number}-${n}`;
    await insertPayment(
      {
        orderId: order.id,
        provider: "paystack",
        method: order.paymentMethod === "card" ? "card" : "momo",
        reference,
        amount: order.total,
        status: "pending",
      },
      tx,
    );
    return { order, reference };
  });

  const channels: ("mobile_money" | "card")[] =
    order.paymentMethod === "card" ? ["card"] : order.paymentMethod === "momo" ? ["mobile_money"] : ["mobile_money", "card"];
  try {
    const init = await initializeTransaction({
      email,
      amount: order.total,
      reference,
      callbackUrl: appUrl("/api/payments/paystack/callback"),
      channels,
      metadata: { orderNumber: order.number },
    });
    return { reference, authorizationUrl: init.authorization_url, order };
  } catch (err) {
    /* nothing was charged: close the attempt so it doesn't sit pending forever */
    await db.transaction(async (tx) => {
      const p = await lockPaymentByReference(reference, tx);
      if (p?.status === "pending") await updatePayment(p.id, { status: "failed" }, tx);
    });
    throw err instanceof ApiError ? err : new ApiError("PAYMENT_PROVIDER", "We couldn't start the payment. Please try again.");
  }
}

/* ---------- admin list filters (GET /api/admin/orders and /export) ---------- */

const ORDER_STATUSES = ["new", "proof", "printing", "ready", "completed", "cancelled"] as const;
const PAYMENT_FILTERS = ["paid", "pending", "failed", "refunded", "unpaid"] as const;

/* "2026-12-01" is the start of that day in Accra (GMT); a full ISO date-time is used as is */
const day = z
  .string()
  .trim()
  .refine((s) => !Number.isNaN(Date.parse(s)), "Enter a date like 2026-12-01");

export const adminOrderFilterQuery = z.object({
  /* comma list, e.g. "new,proof"; "open" means everything not completed or cancelled */
  status: z
    .string()
    .trim()
    .optional()
    .transform((s, c) => {
      if (!s || s === "all") return undefined;
      const list = s === "open" ? ["new", "proof", "printing", "ready"] : s.split(",").map((x) => x.trim()).filter(Boolean);
      const bad = list.find((x) => !(ORDER_STATUSES as readonly string[]).includes(x));
      if (bad) {
        c.addIssue({ code: "custom", message: `Unknown status "${bad}"` });
        return z.NEVER;
      }
      return list as (typeof ORDER_STATUSES)[number][];
    }),
  /* "unpaid" = pending or failed, as on the dashboard tile */
  payment: z.enum([...PAYMENT_FILTERS, "all"]).optional(),
  q: z.string().trim().max(100).optional(),
  from: day.optional(),
  to: day.optional(),
});
