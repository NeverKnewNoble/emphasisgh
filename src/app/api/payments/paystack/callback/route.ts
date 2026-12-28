import type { NextRequest } from "next/server";
import { findPaymentByReference } from "@/db/queries/payments";
import { appUrl } from "../../../_lib/email";
import { applyPaystackResult } from "../../../_lib/orders";
import { verifyTransaction } from "../../../_lib/paystack";

/*
  GET /api/payments/paystack/callback?reference=…&trxref=…
  Paystack sends the shopper here after paying. The query string is only used to find
  the reference: the result comes from Paystack's verify API. The webhook may have
  got there first; applyPaystackResult is idempotent. Always ends in a 302.
*/
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const reference = (params.get("reference") ?? params.get("trxref") ?? "").trim();
  const redirect = (path: string) => Response.redirect(appUrl(path), 302);
  if (!reference || reference.length > 100) return redirect("/checkout?payment=unknown");

  const payment = await findPaymentByReference(reference).catch(() => undefined);
  if (!payment) return redirect("/checkout?payment=unknown");
  const placed = `/checkout?placed=${encodeURIComponent(payment.order.number)}`;

  try {
    const trx = await verifyTransaction(reference);
    if (trx.reference === reference) await applyPaystackResult(trx);
  } catch (err) {
    /* the webhook still settles it; the confirmation page polls /api/orders/[number]/status */
    console.error("[paystack callback] verify failed", reference, err);
  }
  return redirect(placed);
}
