import { applyPaystackResult } from "../../_lib/orders";
import { validSignature, verifyTransaction } from "../../_lib/paystack";

/*
  POST /api/webhooks/paystack: Paystack's event feed, the source of truth for payments.
  Not wrapped in handle(): no Origin header and no session; the HMAC signature is the auth.
  A non-2xx reply makes Paystack retry, so only answer 500 when retrying could help.
*/
export async function POST(req: Request) {
  const raw = await req.text(); // the signature is over the raw body
  const signature = req.headers.get("x-paystack-signature") ?? "";
  if (!validSignature(raw, signature)) return new Response(null, { status: 401 });

  let event: { event?: string; data?: { reference?: unknown } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }

  if (event.event !== "charge.success") return new Response(null, { status: 200 });
  const reference = typeof event.data?.reference === "string" ? event.data.reference : "";
  if (!reference) return new Response(null, { status: 200 });

  try {
    /* check with Paystack again rather than trusting the event body for the amount */
    const trx = await verifyTransaction(reference);
    if (trx.reference !== reference) return new Response(null, { status: 200 });
    const result = await applyPaystackResult(trx);
    if (!result) console.warn("[paystack webhook] unknown reference", reference);
    return new Response(null, { status: 200 });
  } catch (err) {
    console.error("[paystack webhook] failed", reference, err);
    return new Response(null, { status: 500 });
  }
}
