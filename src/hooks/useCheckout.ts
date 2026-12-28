"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { accountKeys } from "@/queries/account";
import { cartKeys } from "@/queries/cart";
import { checkoutQueries } from "@/queries/checkout";
import { checkoutService, type ApiError, type CheckoutInput, type PaymentStart, type PlaceOrderResult, type PromoCheck } from "@/services";
import type { PendingPayment } from "@/types/checkout";
import { setBuyNow } from "@/utils/buyNow";
import { clearCart, EMPTY_CART_VIEW, savePendingPayment, savePromo } from "@/utils/cart";

/* "Apply" on a promo code: a mutation, as it runs on a button press. The result is kept by the caller. */
export function useCheckPromo() {
  return useMutation<PromoCheck, ApiError, { code: string; subtotal: number }>({
    mutationFn: ({ code, subtotal }) => checkoutService.checkPromo(code, subtotal),
  });
}

/*
  Place the order. On success the cart that was bought is emptied (server cart, device cart or
  the buy-now item), the saved promo code is dropped and the account's orders refetch.
  Going to Paystack is left to the caller (goToPayment), after it has kept what it needs.
*/
export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation<PlaceOrderResult, ApiError, CheckoutInput>({
    mutationFn: (input) => checkoutService.placeOrder(input),
    onSuccess: (_result, input) => {
      if (input.buyNow) setBuyNow(null);
      else if (input.lines) clearCart();
      else qc.setQueryData(cartKeys.all, EMPTY_CART_VIEW);
      savePromo(null);
      void qc.invalidateQueries({ queryKey: accountKeys.orders });
    },
  });
}

/* "Try payment again" on a saved order: starts a new Paystack payment */
export function usePayOrder() {
  return useMutation<PaymentStart, ApiError, { number: string; phone?: string; email?: string }>({
    mutationFn: ({ number, phone, email }) => checkoutService.payOrder(number, { phone, email }),
  });
}

/* keep the order number and phone for the return page, then leave for Paystack */
export function goToPayment(pending: PendingPayment, payment: PaymentStart) {
  savePendingPayment(pending);
  window.location.assign(payment.authorizationUrl);
}

/* the order's payment status after Paystack sends the shopper back; polls while it is pending */
export function useOrderStatus(number: string, phone?: string) {
  return useQuery(checkoutQueries.status(number, phone));
}
