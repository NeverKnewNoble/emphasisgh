import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lt, ne, notInArray, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import type { OrderListFilter, Tx } from "@/types/db";
import { categories, orderEvents, orderItems, orders, payments, products } from "@/db/schema";

/* Extra order queries for the order, payment and dashboard routes (src/app/api/{orders,admin/orders,...}) */

function filterWhere({ status, paymentStatus, q, from, to }: OrderListFilter): SQL | undefined {
  let text: SQL | undefined;
  if (q) {
    const term = q.trim();
    const digits = term.replace(/\D/g, "").replace(/^(233|0)/, "");
    text = or(
      ilike(orders.number, `%${term}%`),
      ilike(orders.customerName, `%${term}%`),
      ilike(orders.customerPhone, `%${term}%`),
      /* phones are stored as +233XXXXXXXXX, so "024 555" should still match */
      digits.length >= 3 ? ilike(orders.customerPhone, `%${digits}%`) : undefined,
    );
  }
  return and(
    status?.length ? inArray(orders.status, status) : undefined,
    paymentStatus?.length ? inArray(orders.paymentStatus, paymentStatus) : undefined,
    text,
    from ? gte(orders.placedAt, from) : undefined,
    to ? lt(orders.placedAt, to) : undefined,
  );
}

/* lines, history and payments: everything AdminOrder shows except file uploads */
const adminWith = {
  items: { orderBy: asc(orderItems.position) },
  events: { orderBy: asc(orderEvents.at) },
  payments: { orderBy: desc(payments.createdAt) },
} as const;

export const listOrdersFiltered = (
  filter: OrderListFilter & { limit?: number; offset?: number } = {},
  tx: Tx = db,
) =>
  tx.query.orders.findMany({
    where: filterWhere(filter),
    orderBy: desc(orders.placedAt),
    limit: filter.limit ?? 50,
    offset: filter.offset ?? 0,
    with: adminWith,
  });

export const countOrdersFiltered = async (filter: OrderListFilter = {}, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(orders).where(filterWhere(filter)))[0]?.n ?? 0;

/* CSV export: every matching order with its lines, capped so one request can't run away */
export const listOrdersForExport = (filter: OrderListFilter = {}, max = 5000, tx: Tx = db) =>
  tx.query.orders.findMany({
    where: filterWhere(filter),
    orderBy: desc(orders.placedAt),
    limit: max,
    with: { items: { orderBy: asc(orderItems.position) } },
  });

/* how many payment rows the order has, to number the next reference */
export const countPaymentsForOrder = async (orderId: string, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(payments).where(eq(payments.orderId, orderId)))[0]?.n ?? 0;

export const paymentReferenceExists = async (reference: string, tx: Tx = db) =>
  !!(await tx.select({ id: payments.id }).from(payments).where(eq(payments.reference, reference)).limit(1))[0];

/* ---------- dashboard ---------- */

/* still needs work from the studio */
export const listOpenOrders = (limit = 200, tx: Tx = db) =>
  tx.query.orders.findMany({
    where: notInArray(orders.status, ["completed", "cancelled"]),
    orderBy: desc(orders.placedAt),
    limit,
    with: adminWith,
  });

export const listLatestOrdersFull = (limit = 5, tx: Tx = db) =>
  tx.query.orders.findMany({ orderBy: desc(orders.placedAt), limit, with: adminWith });

/* pending or failed, and not cancelled (the dashboard's "Awaiting payment" tile) */
export const countAwaitingPayment = async (tx: Tx = db) =>
  (
    await tx
      .select({ n: count() })
      .from(orders)
      .where(and(inArray(orders.paymentStatus, ["pending", "failed"]), ne(orders.status, "cancelled")))
  )[0]?.n ?? 0;

export const catalogCounts = async (tx: Tx = db) => {
  const [[p], [d], [c]] = await Promise.all([
    tx.select({ n: count() }).from(products),
    tx.select({ n: count() }).from(products).where(eq(products.status, "draft")),
    tx.select({ n: count() }).from(categories),
  ]);
  return { productCount: p?.n ?? 0, draftCount: d?.n ?? 0, categoryCount: c?.n ?? 0 };
};
