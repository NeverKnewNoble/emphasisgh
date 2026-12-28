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

/* WhatsApp chat link to a Ghana phone number, with a message filled in */
export const waLink = (phone: string, text: string) => `https://wa.me/233${phone.replace(/\D/g, "").replace(/^0/, "")}?text=${encodeURIComponent(text)}`;

/* Why an open order needs staff attention, or null when it doesn't */
export function attentionReason(o: AdminOrder) {
  if (o.payment.status === "failed") return "Payment failed. Contact the customer to pay again.";
  if (o.payment.status === "pending") return "Waiting for payment before printing.";
  if (o.status === "new") return "New order. Check the artwork and send a proof.";
  if (o.status === "ready") return o.fulfilment === "pickup" ? "Ready. Waiting for the customer to collect." : "Ready. Book the delivery.";
  return null;
}

/* ---------- API orders (AdminOrderDto) ---------- */

/* the payment method label the API sends back → the value POST …/payments takes */
export const paymentMethodValue = (label: string): "momo" | "card" | "cash" =>
  label === "Card" ? "card" : label === "Cash" ? "cash" : "momo";

/* the Orders page's status chip and payment select → GET /api/admin/orders filter */
export const toOrderFilter = (status: AdminOrderStatus | "all", payment: "all" | "paid" | "unpaid" | "refunded") => ({
  ...(status !== "all" && { status: [status] }),
  ...(payment !== "all" && { payment }),
  limit: 200,
});

/* search box: order number, customer name or phone */
export const matchesOrderSearch = (o: AdminOrder, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || o.id.toLowerCase().includes(q) || o.customer.name.toLowerCase().includes(q) || o.customer.phone.replace(/\s/g, "").includes(q.replace(/\s/g, ""));
};
