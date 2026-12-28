import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaystackTransaction } from "@/types/api/paystack";
import { toPesewas } from "@/utils/api/paystack";
import { ApiError } from "./errors";

/* Minimal Paystack client (https://paystack.com/docs/api). Amounts are in pesewas. */
const BASE = "https://api.paystack.co";

function secret() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new ApiError("PAYMENT_PROVIDER", "Online payment isn't set up yet. Please choose another way to pay.");
  return key;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("PAYMENT_PROVIDER", "We couldn't reach the payment provider. Please try again.");
  }
  const json = (await res.json().catch(() => null)) as { status: boolean; message: string; data: T } | null;
  if (!res.ok || !json?.status) {
    throw new ApiError("PAYMENT_PROVIDER", json?.message ?? "The payment provider refused the request.");
  }
  return json.data;
}


export function initializeTransaction(input: {
  email: string;
  amount: number; // cedis
  reference: string;
  callbackUrl: string;
  channels?: ("mobile_money" | "card")[];
  metadata?: Record<string, unknown>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: toPesewas(input.amount),
      currency: "GHS",
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: input.channels,
      metadata: input.metadata,
    }),
  });
}

export const verifyTransaction = (reference: string) =>
  call<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);

/* x-paystack-signature is HMAC-SHA512 of the raw body with the secret key. */
export function validSignature(raw: string, signature: string) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !signature) return false;
  const expected = Buffer.from(createHmac("sha512", key).update(raw).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
