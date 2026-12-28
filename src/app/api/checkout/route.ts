import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { lockPromoCode, findPromoCode, incrementPromoUse } from "@/db/queries/checkout";
import { listCartRows } from "@/db/queries/checkout-routes";
import { insertOrder, insertOrderEvent, insertOrderItemFiles, insertOrderItems } from "@/db/queries/orders";
import { insertPayment } from "@/db/queries/payments";
import { clearCart } from "@/db/queries/shopping";
import type { PaymentMethod, PlacedOrder } from "@/types/checkout";
import { formatCedi, pluralise } from "@/utils/format";
import type { Priced } from "@/types/api/checkout";
import type { LineInput } from "@/types/api/pricing";
import { rowToInput } from "@/utils/api/cart";
import { esc } from "@/utils/api/email";
import { displayPhone, normalisePhone } from "@/utils/api/phone";
import { evaluatePromo, round2, subtotalOf } from "@/utils/api/pricing";
import { cartLineInput } from "../_lib/cart";
import { appUrl, sendEmail, studioEmail } from "../_lib/email";
import { ApiError, unprocessable } from "../_lib/errors";
import { body, clientIp, created, handle, rateLimit } from "../_lib/http";
import { initializeTransaction } from "../_lib/paystack";
import { deliveryFor, priceLine, rushFeeFor } from "../_lib/pricing";

/* ---------- input (docs/02, CheckoutInput) ---------- */

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => v || undefined);

const checkoutInput = z
  .object({
    lines: z.array(cartLineInput).max(100).optional(),
    buyNow: z.boolean().optional().default(false),
    customer: z.object({
      name: text(120).min(2, "Enter your name"),
      phone: text(30).min(1, "Enter a phone number"),
      email: z
        .union([z.literal(""), z.email("Enter a valid email").max(200)])
        .optional()
        .transform((v) => v?.toLowerCase() || undefined),
      business: optionalText(120),
    }),
    delivery: z.object({
      method: z.enum(["pickup", "accra", "outside"]),
      street: optionalText(200),
      city: optionalText(100),
      gps: optionalText(20).transform((v) => v?.toUpperCase()),
      landmark: optionalText(200),
    }),
    rush: z.boolean(),
    payment: z.enum(["momo", "card", "cash"]),
    promoCode: optionalText(40),
    notes: optionalText(2000),
  })
  .superRefine((v, ctx) => {
    if (v.delivery.method === "pickup") return;
    if (!v.delivery.street) ctx.addIssue({ code: "custom", path: ["delivery", "street"], message: "Enter a street address or area" });
    if (!v.delivery.city) ctx.addIssue({ code: "custom", path: ["delivery", "city"], message: "Enter a town or city" });
  });

const HOUR = 60 * 60 * 1000;
const CHANNELS: Record<Exclude<PaymentMethod, "cash">, "mobile_money" | "card"> = { momo: "mobile_money", card: "card" };

/*
  POST /api/checkout (guest or signed in), 10 an hour per IP.
  → 201 { order: PlacedOrder, payment: { reference, authorizationUrl } | null, paymentError?: string }
  For momo/card, payment is null with paymentError set when Paystack couldn't start the payment:
  the order is saved (payment pending) and the shopper can retry with POST /api/orders/[number]/pay.
*/
export const POST = handle("public", async (req, _ctx, viewer) => {
  rateLimit(`checkout:ip:${clientIp(req)}`, 10, HOUR);
  if (viewer) rateLimit(`checkout:user:${viewer.id}`, 10, HOUR);

  const input = await body(req, checkoutInput);

  const phone = normalisePhone(input.customer.phone);
  if (!phone)
    throw new ApiError("VALIDATION", "Check the highlighted fields.", { "customer.phone": "Enter a Ghana mobile number, e.g. 024 123 4567" });

  const isPickup = input.delivery.method === "pickup";
  if (input.payment === "cash" && !isPickup)
    throw unprocessable("Pay at pickup is only for orders you collect. Choose Mobile Money or card.", {
      payment: "Choose Mobile Money or card for delivery",
    });

  const online = input.payment !== "cash";
  const email = input.customer.email ?? viewer?.email;
  /* Paystack needs an email to start a payment */
  if (online && !email)
    throw new ApiError("VALIDATION", "Check the highlighted fields.", { "customer.email": "Enter your email to pay online" });

  /* signed in and not "Buy now": the server cart. Otherwise the lines in the body. */
  const fromCart = !!viewer && !input.buyNow;

  const placed = await db.transaction(async (tx) => {
    const inputs: LineInput[] = fromCart
      ? (await listCartRows(viewer.id, tx)).map(rowToInput).filter((l): l is LineInput => !!l)
      : (input.lines ?? []);
    if (!inputs.length) throw unprocessable("Your cart is empty.");

    /* price every line from the database */
    const priced: Priced[] = [];
    const problems: Record<string, string> = {};
    for (const [i, line] of inputs.entries()) {
      const p = await priceLine(line, { viewerId: viewer?.id ?? null, tx });
      if (p.ok) priced.push(p);
      else problems[`lines.${i}`] = p.message;
    }
    const messages = Object.values(problems);
    if (messages.length) throw unprocessable(messages.length === 1 ? messages[0] : `Some items need attention: ${messages.join(" ")}`, problems);

    /* totals */
    const subtotal = subtotalOf(priced);
    const rushFee = input.rush ? await rushFeeFor(subtotal, tx) : 0;
    const delivery = await deliveryFor(input.delivery.method, tx);

    let promo: Extract<ReturnType<typeof evaluatePromo>, { ok: true }> | null = null;
    if (input.promoCode) {
      const found = await findPromoCode(input.promoCode, tx);
      const locked = found ? await lockPromoCode(found.id, tx) : undefined;
      const result = evaluatePromo(locked, subtotal);
      if (!result.ok) throw unprocessable(result.reason, { promoCode: result.reason });
      promo = result;
      await incrementPromoUse(result.promo.id, tx);
    }
    const discount = promo?.discount ?? 0;
    const total = Math.max(0, round2(subtotal - discount + rushFee + delivery.fee));

    /* the order; its number comes from the order_number_seq default */
    const order = await insertOrder(
      {
        userId: viewer?.id ?? null,
        customerName: input.customer.name,
        customerPhone: phone,
        customerEmail: input.customer.email ?? viewer?.email ?? null,
        customerBusiness: input.customer.business ?? null,
        deliveryMethod: input.delivery.method,
        fulfilment: isPickup ? "pickup" : "delivery",
        street: isPickup ? null : (input.delivery.street ?? null),
        city: isPickup ? null : (input.delivery.city ?? null),
        gps: isPickup ? null : (input.delivery.gps ?? null),
        landmark: isPickup ? null : (input.delivery.landmark ?? null),
        rush: input.rush,
        subtotal,
        rushFee,
        deliveryFee: delivery.fee,
        discount,
        total,
        promoCodeId: promo?.promo.id ?? null,
        promoCode: promo?.promo.code ?? null,
        paymentMethod: input.payment,
        paymentStatus: "pending",
        status: "new",
        customerNote: input.notes ?? null,
      },
      tx,
    );

    const items = await insertOrderItems(
      priced.map((p, position) => ({
        orderId: order.id,
        position,
        kind: p.kind,
        productId: p.productId,
        readyItemId: p.readyItemId,
        readySizeId: p.readySizeId,
        productCode: p.snapshot.productCode,
        name: p.line.name,
        href: p.line.href,
        art: p.line.art,
        color: p.line.color ?? null,
        image: p.snapshot.image,
        unitLabel: p.line.unitLabel,
        selection: p.selection,
        options: p.line.options,
        quantity: p.line.quantity,
        basePrice: p.snapshot.basePrice,
        tierDiscount: p.snapshot.tierDiscount,
        unitPrice: p.snapshot.unitPrice,
        lineTotal: p.snapshot.lineTotal,
      })),
      tx,
    );
    const itemIdAt = new Map(items.map((it) => [it.position, it.id]));
    await insertOrderItemFiles(
      priced.flatMap((p, position) => p.fileIds.map((uploadId) => ({ orderItemId: itemIdAt.get(position)!, uploadId }))),
      tx,
    );

    await insertOrderEvent({ orderId: order.id, status: "new", actorName: "Customer" }, tx);

    /* a pending Paystack attempt; nothing to charge on a free order */
    const reference = online && total > 0 ? `${order.number}-${randomBytes(5).toString("hex")}` : null;
    if (reference && input.payment !== "cash") {
      await insertPayment(
        { orderId: order.id, provider: "paystack", method: input.payment, reference, amount: total, status: "pending" },
        tx,
      );
    }

    if (fromCart) await clearCart(viewer.id, tx);

    return { order, priced, delivery, reference };
  });

  const { order, priced, delivery, reference } = placed;

  /* start the Paystack payment once the order is saved */
  let payment: { reference: string; authorizationUrl: string } | null = null;
  let paymentError: string | undefined;
  if (reference && input.payment !== "cash") {
    try {
      const tx = await initializeTransaction({
        email: email!,
        amount: order.total,
        reference,
        callbackUrl: appUrl("/api/payments/paystack/callback"),
        channels: [CHANNELS[input.payment]],
        metadata: { orderId: order.id, orderNumber: order.number },
      });
      payment = { reference, authorizationUrl: tx.authorization_url };
    } catch (err) {
      console.error(`[checkout] Paystack initialize failed for ${order.number}`, err);
      paymentError =
        err instanceof ApiError
          ? err.message
          : "We couldn't start the payment. Your order is saved: you can pay for it from the confirmation page.";
    }
  }

  const result: PlacedOrder = {
    number: order.number,
    lines: priced.map((p) => p.line),
    phone: displayPhone(phone),
    deliveryLabel: delivery.label,
    rush: order.rush,
    payment: order.paymentMethod,
    total: order.total,
  };

  after(() => sendOrderEmails(result, order.customerName, order.customerEmail, priced));

  return created({ order: result, payment, ...(paymentError ? { paymentError } : {}) });
});

/* ---------- confirmation email ---------- */

async function sendOrderEmails(order: PlacedOrder, name: string, customerEmail: string | null, priced: Priced[]) {
  const rows = priced
    .map(
      (p) =>
        `<tr><td style="padding:4px 12px 4px 0">${esc(p.line.name)}, ${esc(pluralise(p.line.quantity, p.line.unitLabel))}${
          p.line.options.length ? `<br><small>${esc(p.line.options.map((o) => `${o.label}: ${o.value}`).join(", "))}</small>` : ""
        }</td><td style="padding:4px 0;text-align:right">${esc(formatCedi(p.snapshot.lineTotal))}</td></tr>`,
    )
    .join("");
  const summary = `
    <table style="border-collapse:collapse">${rows}</table>
    <p>${esc(order.deliveryLabel)}${order.rush ? ", rush order" : ""}<br><strong>Total: ${esc(formatCedi(order.total))}</strong></p>`;

  const sends: Promise<unknown>[] = [];
  if (customerEmail) {
    sends.push(
      sendEmail({
        to: customerEmail,
        subject: `Your EMFARSIS order ${order.number}`,
        html: `<p>Hello ${esc(name)},</p>
          <p>Thank you for your order <strong>${esc(order.number)}</strong>. We will check your artwork and contact you on ${esc(order.phone)} to confirm the details.</p>
          ${summary}
          <p>If you still need to send design files, reply on WhatsApp with your order number.</p>`,
      }),
    );
  }
  const studio = studioEmail();
  if (studio) {
    sends.push(
      sendEmail({
        to: studio,
        subject: `New order ${order.number} (${formatCedi(order.total)})`,
        html: `<p>New order <strong>${esc(order.number)}</strong> from ${esc(name)}, ${esc(order.phone)}. Payment: ${esc(order.payment)}.</p>
          ${summary}
          <p><a href="${esc(appUrl(`/admin/orders/${order.number}`))}">Open in the admin</a></p>`,
        ...(customerEmail ? { replyTo: customerEmail } : {}),
      }),
    );
  }
  await Promise.all(sends);
}
