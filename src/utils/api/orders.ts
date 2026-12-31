import type { AdminOrderFilterQuery, CustomerOrder, OrderForAdmin } from "@/types/api/orders";
import type { Viewer } from "@/types/api/session";
import type { OrderItemRow, OrderListFilter, OrderRow } from "@/types/db";
import type { OrderStatus } from "@/types/account";
import type { AdminOrder, AdminOrderStatus } from "@/types/admin";
import { displayPhone, normalisePhone } from "@/utils/api/phone";

/* Pure order helpers for the customer and admin order routes (_lib/orders.ts holds the database work). */

/* ---------- access ---------- */

/* the order's phone matches what the caller typed */
export const phoneMatches = (order: Pick<OrderRow, "customerPhone">, phone: string | undefined | null) => {
  if (!phone) return false;
  const p = normalisePhone(phone);
  return !!p && p === normalisePhone(order.customerPhone);
};

/* signed-in owner of the order, or staff */
export const viewerCanSee = (order: Pick<OrderRow, "userId">, viewer: Viewer | null) =>
  !!viewer && (viewer.role !== "customer" || (!!order.userId && order.userId === viewer.id));

/* ---------- row → UI mappers ---------- */

export const PICKUP_WHERE = "EMFARSIS studio, Accra";

const CUSTOMER_STATUS: Record<AdminOrderStatus, OrderStatus> = {
  new: "received",
  proof: "proof",
  printing: "printing",
  ready: "ready",
  completed: "completed",
  /* types/account.ts has no "cancelled": closest closed step, with cancelled: true alongside */
  cancelled: "completed",
};

export const toCustomerOrder = (o: OrderRow & { items: OrderItemRow[] }): CustomerOrder => ({
  id: o.number,
  placed: o.placedAt.toISOString(),
  status: CUSTOMER_STATUS[o.status],
  fulfilment: o.fulfilment,
  where: o.fulfilment === "pickup" ? PICKUP_WHERE : [o.street, o.city].filter(Boolean).join(", ") || "Delivery",
  lines: o.items.map((i) => ({
    name: i.name,
    href: i.href,
    art: i.art,
    color: i.color ?? undefined,
    quantity: i.quantity,
    unitLabel: i.unitLabel,
    /* Shop products read "Royal blue · M" */
    details: i.options.map((opt) => opt.value).join(i.kind === "ready" ? " · " : ", "),
    total: i.lineTotal,
  })),
  delivery: o.deliveryFee,
  due: o.dueOn ?? undefined,
  cancelled: o.status === "cancelled",
  paymentStatus: o.paymentStatus,
  paymentMethod: o.paymentMethod,
  subtotal: o.subtotal,
  rushFee: o.rushFee,
  discount: o.discount,
  total: o.total,
});

export const METHOD_LABEL = { momo: "Mobile money", card: "Card", cash: "Cash" } as const;

/* types/admin.ts AdminOrder, plus money, due date, files and payments the type doesn't have yet */
export const toAdminOrder = (o: OrderForAdmin) => {
  const order: AdminOrder = {
    id: o.number,
    placed: o.placedAt.toISOString(),
    customer: { name: o.customerName, email: o.customerEmail ?? "", phone: displayPhone(o.customerPhone) },
    lines: o.items.map((i) => ({
      product: i.name,
      productId: i.productCode ?? "",
      art: i.art,
      color: i.color ?? undefined,
      quantity: i.quantity,
      unitLabel: i.unitLabel,
      options: i.options,
      unitPrice: i.unitPrice,
    })),
    delivery: o.deliveryFee,
    fulfilment: o.fulfilment,
    address: [o.street, o.city, o.gps, o.landmark].filter(Boolean).join(", ") || undefined,
    payment: {
      status: o.paymentStatus,
      /* "Cash" isn't in the type yet; OrderDetail only prints it */
      method: METHOD_LABEL[o.paymentMethod] as AdminOrder["payment"]["method"],
      reference: o.payments?.find((p) => p.status === "paid" || p.status === "refunded")?.reference,
    },
    status: o.status,
    history: (o.events ?? []).map((e) => ({
      status: e.status,
      at: e.at.toISOString(),
      by: e.actorName,
      note: e.note ?? undefined,
    })),
    customerNote: o.customerNote ?? undefined,
  };
  return {
    ...order,
    lines: order.lines.map((l, idx) => ({
      ...l,
      lineTotal: o.items[idx].lineTotal,
      files: (o.items[idx].files ?? []).map(({ upload: u }) => ({
        id: u.id,
        url: u.url,
        filename: u.filename,
        mimeType: u.mimeType,
        size: u.sizeBytes,
      })),
    })),
    business: o.customerBusiness ?? undefined,
    deliveryMethod: o.deliveryMethod,
    rush: o.rush,
    subtotal: o.subtotal,
    rushFee: o.rushFee,
    discount: o.discount,
    promoCode: o.promoCode ?? undefined,
    total: o.total,
    dueOn: o.dueOn ?? undefined,
    payments: (o.payments ?? []).map((p) => ({
      reference: p.reference,
      provider: p.provider,
      method: p.method,
      amount: p.amount,
      status: p.status,
      channel: p.channel ?? undefined,
      paidAt: p.paidAt?.toISOString(),
      createdAt: p.createdAt.toISOString(),
    })),
  };
};

/* ---------- status workflow ---------- */

export const FLOW: AdminOrderStatus[] = ["new", "proof", "printing", "ready", "completed"];

/* forward any number of steps, back one step to fix a mistake, cancel while open.
   Reopening a completed or cancelled order is owner-only. */
export function canMove(from: AdminOrderStatus, to: AdminOrderStatus, role: Viewer["role"]) {
  if (from === to) return false;
  if (from === "completed" || from === "cancelled") return role === "owner" && to !== "cancelled";
  if (to === "cancelled") return true;
  const a = FLOW.indexOf(from);
  const b = FLOW.indexOf(to);
  return b > a || b === a - 1;
}

/* a forward move the customer should hear about (not a correction or a reopen) */
export const isForwardMove = (from: AdminOrderStatus, to: AdminOrderStatus) =>
  to === "cancelled" || (from !== "cancelled" && FLOW.indexOf(to) > FLOW.indexOf(from));

/* "Esi (studio)" for order_events.actor_name */
export const staffActor = (viewer: Viewer) => ({ actorId: viewer.id, actorName: `${viewer.name.split(" ")[0]} (studio)` });

/* ---------- messages ---------- */

/* wa.me link with the text typed out, for the admin buttons */
export function whatsappLink(phone: string, text: string) {
  const p = normalisePhone(phone);
  const digits = (p ?? phone).replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/* ---------- admin list filters (GET /api/admin/orders and /export) ---------- */

export function toOrderListFilter(f: AdminOrderFilterQuery): OrderListFilter {
  const dateOnly = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  const to = f.to ? new Date(f.to) : undefined;
  /* a plain "to" date includes that whole day */
  if (to && dateOnly(f.to!)) to.setUTCDate(to.getUTCDate() + 1);
  return {
    status: f.status,
    paymentStatus:
      !f.payment || f.payment === "all" ? undefined : f.payment === "unpaid" ? ["pending", "failed"] : [f.payment],
    q: f.q || undefined,
    from: f.from ? new Date(f.from) : undefined,
    to,
  };
}

/* ---------- CSV export (GET /api/admin/orders/export) ---------- */

/* text cells that a spreadsheet would run as a formula get a leading apostrophe */
export const csvCell = (v: string | number) => {
  if (typeof v === "number") return String(v);
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const ORDER_EXPORT_HEADER = [
  "Order", "Placed", "Customer", "Phone", "Email", "Product", "Options", "Quantity",
  "Line total", "Order total", "Status", "Payment", "Payment method", "Fulfilment",
];

/* ---------- dashboard ---------- */

/* Monday 00:00 in Accra (GMT all year, so UTC) */
export function startOfWeek(now: Date) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}
