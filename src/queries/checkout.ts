import { queryOptions } from "@tanstack/react-query";
import { checkoutService } from "@/services";

const POLL_MS = 2_000;
const POLL_FOR_MS = 2 * 60_000;

/* Order status after returning from Paystack: polls every 2 s while payment is pending, for up to 2 minutes */
export const checkoutKeys = {
  status: (number: string) => ["orders", "status", number] as const,
};

export const checkoutQueries = {
  status: (number: string, phone?: string) =>
    queryOptions({
      queryKey: checkoutKeys.status(number),
      queryFn: ({ signal }) => checkoutService.getOrderStatus(number, phone, signal),
      staleTime: 0,
      // dataUpdateCount counts the polls so far; stop after POLL_FOR_MS
      refetchInterval: (q) =>
        q.state.data?.paymentStatus === "pending" && q.state.dataUpdateCount * POLL_MS < POLL_FOR_MS ? POLL_MS : false,
    }),
};
