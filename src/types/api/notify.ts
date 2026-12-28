import type { OrderRow } from "@/types/db";

/* The order fields the customer emails in _lib/notify.ts read. */
export type OrderInfo = Pick<
  OrderRow,
  "number" | "customerName" | "customerEmail" | "fulfilment" | "street" | "city" | "total" | "userId"
>;
