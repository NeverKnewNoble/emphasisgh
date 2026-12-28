import "server-only";
import { findUserById } from "@/db/queries/users";
import type { OrderInfo } from "@/types/api/notify";
import type { AdminOrderStatus } from "@/types/admin";
import { formatCedi } from "@/utils/format";
import { esc } from "@/utils/api/email";
import { appUrl, sendEmail } from "./email";

/*
  Order emails to the customer. Fire-and-forget: call inside after() from next/server.
  sendEmail never throws; the lookups here are wrapped so nothing reaches the request.
*/

const firstName = (name: string) => esc(name.trim().split(/\s+/)[0] ?? "there");

const wrap = (body: string) =>
  `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111">${body}<p style="margin-top:24px;color:#555">EMFARSIS, Accra</p></div>`;

function statusMessage(o: OrderInfo, status: AdminOrderStatus): { subject: string; text: string } | null {
  const n = esc(o.number);
  const where = [o.street, o.city].filter(Boolean).join(", ");
  switch (status) {
    case "proof":
      return {
        subject: `Your proof for ${o.number} is ready`,
        text: `We've prepared a proof for order <strong>${n}</strong>. Please check it and reply to approve it, so we can start printing.`,
      };
    case "printing":
      return { subject: `Order ${o.number} is printing`, text: `Good news: order <strong>${n}</strong> is now being printed.` };
    case "ready":
      return o.fulfilment === "pickup"
        ? {
            subject: `Order ${o.number} is ready for pickup`,
            text: `Order <strong>${n}</strong> is ready. You can collect it from the EMFARSIS studio in Accra.`,
          }
        : {
            subject: `Order ${o.number} is out for delivery`,
            text: `Order <strong>${n}</strong> is on its way${where ? ` to ${esc(where)}` : ""}.`,
          };
    case "completed":
      return {
        subject: `Order ${o.number} is complete`,
        text: `Order <strong>${n}</strong> has been ${o.fulfilment === "pickup" ? "picked up" : "delivered"}. Thank you for printing with us.`,
      };
    case "cancelled":
      return {
        subject: `Order ${o.number} was cancelled`,
        text: `Order <strong>${n}</strong> has been cancelled. If you've already paid, we'll be in touch about your refund.`,
      };
    default:
      return null;
  }
}

/* "Your order is printing / ready / …". Respects the account's smsUpdates switch for "ready". */
export async function orderStatusChanged(o: OrderInfo, status: AdminOrderStatus) {
  try {
    if (!o.customerEmail) return;
    const msg = statusMessage(o, status);
    if (!msg) return;
    if (status === "ready" && o.userId) {
      const user = await findUserById(o.userId);
      if (user && !user.smsUpdates) return;
    }
    const link = o.userId ? `<p><a href="${appUrl("/account/orders")}">See your orders</a></p>` : "";
    await sendEmail({
      to: o.customerEmail,
      subject: msg.subject,
      html: wrap(`<p>Hello ${firstName(o.customerName)},</p><p>${msg.text}</p>${link}`),
    });
  } catch (err) {
    console.error("[notify] status email failed", err);
  }
}

/* The Paystack link staff send from the admin */
export async function paymentLink(o: OrderInfo, url: string) {
  try {
    if (!o.customerEmail) return;
    await sendEmail({
      to: o.customerEmail,
      subject: `Pay for order ${o.number}`,
      html: wrap(
        `<p>Hello ${firstName(o.customerName)},</p>` +
          `<p>Your artwork for order <strong>${esc(o.number)}</strong> is confirmed. The total is <strong>${esc(formatCedi(o.total))}</strong>.</p>` +
          `<p><a href="${esc(url)}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;text-decoration:none;border-radius:6px">Pay now with MoMo or card</a></p>` +
          `<p style="color:#555">Or open this link: ${esc(url)}</p>`,
      ),
    });
  } catch (err) {
    console.error("[notify] payment link email failed", err);
  }
}
