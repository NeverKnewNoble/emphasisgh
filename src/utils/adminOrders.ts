import type { AdminOrder, AdminOrderLine, AdminOrderStatus, PaymentStatus } from "@/types/admin";

/* Client-safe helpers for admin orders */

/* The agreed workflow, in order; "cancelled" can be set from any step */
export const ADMIN_STATUSES: AdminOrderStatus[] = ["new", "proof", "printing", "ready", "completed", "cancelled"];

export const STATUS_LABELS: Record<AdminOrderStatus, string> = {
  new: "New",
  proof: "Proof sent",
  printing: "Printing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Awaiting payment",
  failed: "Payment failed",
  refunded: "Refunded",
};

export const adminLineTotal = (l: AdminOrderLine) => Math.round(l.unitPrice * l.quantity * 100) / 100;
export const adminSubtotal = (o: AdminOrder) => Math.round(o.lines.reduce((s, l) => s + adminLineTotal(l), 0) * 100) / 100;
export const adminTotal = (o: AdminOrder) => adminSubtotal(o) + o.delivery;
export const itemCount = (o: AdminOrder) => o.lines.reduce((s, l) => s + l.quantity, 0);

/* Open = still needs work from the studio */
export const isOpen = (o: AdminOrder) => o.status !== "completed" && o.status !== "cancelled";

/* "6 Dec, 09:42" in Accra time (GMT, no daylight saving) */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });

export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Accra" });
