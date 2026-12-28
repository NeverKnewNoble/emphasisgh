import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { ApiError } from "./http/ApiError";
import { errorManager } from "./http/errorManager";
import type { CheckoutInput, OrderStatusResult, PaymentStart, PlaceOrderResult, PromoCheck, WaitForPaymentOptions } from "@/types/services";

export class CheckoutService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* POST /api/promo-codes/check { code, subtotal } → { code, discount, label }: 422 with the reason in message + fields.code */
  async checkPromo(code: string, subtotal: number): Promise<PromoCheck> {
    try {
      return await this.api.post<PromoCheck>("/api/promo-codes/check", { code, subtotal });
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.checkPromo");
    }
  }

  /*
    POST /api/checkout → 201 { order, payment, paymentError? }
    momo/card: send the shopper to payment.authorizationUrl. cash or a free order: payment is null.
    400 fields["customer.phone"] / fields["customer.email"] (paying online without an email);
    422 fields["lines.i"] per bad line, fields.payment (cash with delivery), fields.promoCode.
  */
  async placeOrder(input: CheckoutInput): Promise<PlaceOrderResult> {
    try {
      return await this.api.post<PlaceOrderResult>("/api/checkout", input);
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.placeOrder");
    }
  }

  /* POST /api/orders/[number]/pay { phone (guests), email? (if the order has none) } → { reference, authorizationUrl } */
  async payOrder(number: string, proof: { phone?: string; email?: string } = {}): Promise<PaymentStart> {
    try {
      return await this.api.post<PaymentStart>(`/api/orders/${seg(number)}/pay`, proof);
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.payOrder");
    }
  }

  /* GET /api/orders/[number]/status?phone= → { number, status, paymentStatus }: guests must send the phone on the order */
  async getOrderStatus(number: string, phone?: string, signal?: AbortSignal): Promise<OrderStatusResult> {
    try {
      return await this.api.get<OrderStatusResult>(`/api/orders/${seg(number)}/status`, { query: { phone }, signal });
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.getOrderStatus");
    }
  }

  /*
    For the confirmation page after Paystack sends the shopper back to /checkout?placed={number}:
    polls the status until the payment is no longer pending, or gives up after `timeoutMs`
    (the webhook may still settle it later; the page then says "we'll confirm shortly").
    Aborting the signal rejects with an ApiError("ABORTED"), which errorManager doesn't report.
  */
  async waitForPayment(
    number: string,
    { phone, intervalMs = 3000, timeoutMs = 60_000, signal }: WaitForPaymentOptions = {},
  ): Promise<OrderStatusResult> {
    try {
      const until = Date.now() + timeoutMs;
      for (;;) {
        const status = await this.api.get<OrderStatusResult>(`/api/orders/${seg(number)}/status`, { query: { phone }, signal });
        if (status.paymentStatus !== "pending" || Date.now() >= until) return status;
        await sleep(Math.min(intervalMs, Math.max(0, until - Date.now())), signal);
      }
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.waitForPayment");
    }
  }
}

const aborted = () => new ApiError("ABORTED", "The request was cancelled.", 0);

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(aborted());
    const onAbort = () => {
      clearTimeout(t);
      reject(aborted());
    };
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
