import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lt, or, sum } from "drizzle-orm";
import { db } from "@/db";
import type { AdminOrderFilter, Tx } from "@/types/db";
import { orderEvents, orderItemFiles, orderItems, orders, payments } from "@/db/schema";

export const insertOrder = async (values: typeof orders.$inferInsert, tx: Tx = db) =>
  (await tx.insert(orders).values(values).returning())[0];

/* Drizzle throws on an empty values list, so an empty list is a no-op */
export const insertOrderItems = async (rows: (typeof orderItems.$inferInsert)[], tx: Tx = db) =>
  rows.length ? tx.insert(orderItems).values(rows).returning({ id: orderItems.id, position: orderItems.position }) : [];

export const insertOrderItemFiles = async (rows: (typeof orderItemFiles.$inferInsert)[], tx: Tx = db) => {
  if (rows.length) await tx.insert(orderItemFiles).values(rows);
};

export const insertOrderEvent = (values: typeof orderEvents.$inferInsert, tx: Tx = db) =>
  tx.insert(orderEvents).values(values);

/* items with their files and uploads, the status history, and payments (newest first) */
const fullOrder = {
  items: { orderBy: asc(orderItems.position), with: { files: { with: { upload: true } } } },
  events: { orderBy: asc(orderEvents.at) },
  payments: { orderBy: desc(payments.createdAt) },
} as const;

export const findOrderByNumber = (number: string, tx: Tx = db) =>
  tx.query.orders.findFirst({ where: eq(orders.number, number), with: fullOrder });

export const findOrderById = (id: string, tx: Tx = db) =>
  tx.query.orders.findFirst({ where: eq(orders.id, id), with: fullOrder });

/* row-locked, for status and payment changes; call inside a transaction */
export const lockOrder = async (id: string, tx: Tx) =>
  (await tx.select().from(orders).where(eq(orders.id, id)).for("update"))[0];

/* /account/orders */
export const listOrdersForUser = (userId: string, tx: Tx = db) =>
  tx.query.orders.findMany({
    where: eq(orders.userId, userId),
    orderBy: desc(orders.placedAt),
    with: { items: { orderBy: asc(orderItems.position) } },
  });

/* /admin/orders */
export const listOrders = (
  { status, paymentStatus, q, from, to, limit = 50, offset = 0 }: AdminOrderFilter = {},
  tx: Tx = db,
) =>
  tx.query.orders.findMany({
    where: and(
      status?.length ? inArray(orders.status, status) : undefined,
      paymentStatus ? eq(orders.paymentStatus, paymentStatus) : undefined,
      q
        ? or(ilike(orders.number, `%${q}%`), ilike(orders.customerName, `%${q}%`), ilike(orders.customerPhone, `%${q}%`))
        : undefined,
      from ? gte(orders.placedAt, from) : undefined,
      to ? lt(orders.placedAt, to) : undefined,
    ),
    orderBy: desc(orders.placedAt),
    limit,
    offset,
    with: { items: { orderBy: asc(orderItems.position) } },
  });

export const updateOrder = async (id: string, values: Partial<typeof orders.$inferInsert>, tx: Tx = db) =>
  (await tx.update(orders).set(values).where(eq(orders.id, id)).returning())[0];

/* dashboard tiles */
export const orderCountsByStatus = (tx: Tx = db) =>
  tx.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status);

/* sum() comes back as a numeric string, or null when nothing matched */
export const paidRevenueBetween = async (from: Date, to: Date, tx: Tx = db) => {
  const [row] = await tx
    .select({ total: sum(orders.total) })
    .from(orders)
    .where(and(eq(orders.paymentStatus, "paid"), gte(orders.placedAt, from), lt(orders.placedAt, to)));
  return Number(row?.total ?? 0);
};

export const latestOrders = (limit = 5, tx: Tx = db) =>
  tx.query.orders.findMany({ orderBy: desc(orders.placedAt), limit, with: { items: true } });
