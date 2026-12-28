import type { z } from "zod";
import type { adminOrderFilterQuery } from "@/app/api/_lib/orders";
import type { OrderEventRow, OrderItemRow, OrderRow, PaymentRow, UploadRow } from "@/types/db";
import type { Order } from "@/types/account";
import type { toAdminOrder } from "@/utils/api/orders";

/* Order shapes for the customer and admin order routes. */

export type ItemWithFiles = OrderItemRow & { files?: { upload: UploadRow }[] };

export type OrderForAdmin = OrderRow & {
  items: ItemWithFiles[];
  events?: OrderEventRow[];
  payments?: PaymentRow[];
};

/* types/account.ts Order, plus fields the type doesn't have yet (see the API report) */
export type CustomerOrder = Order & {
  cancelled: boolean;
  paymentStatus: OrderRow["paymentStatus"];
  paymentMethod: OrderRow["paymentMethod"];
  subtotal: number;
  rushFee: number;
  discount: number;
  total: number;
};

export type AdminOrderDto = ReturnType<typeof toAdminOrder>;

export type PaymentOutcome = "paid" | "failed" | "pending" | "mismatch" | "already-paid";

/* GET /api/admin/orders and /export query, parsed */
export type AdminOrderFilterQuery = z.infer<typeof adminOrderFilterQuery>;
