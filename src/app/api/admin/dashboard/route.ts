import { orderCountsByStatus, paidRevenueBetween } from "@/db/queries/orders";
import {
  catalogCounts, countAwaitingPayment, listLatestOrdersFull, listOpenOrders,
} from "@/db/queries/orders-routes";
import type { AdminOrderStatus } from "@/types/admin";
import { handle } from "../../_lib/http";
import { startOfWeek, toAdminOrder } from "@/utils/api/orders";

/*
  GET /api/admin/dashboard: AdminDashboardSummary (see src/types/services/admin.ts)
  plus the tile numbers worked out in the database. `orders` holds the open orders (up to 200)
  and the latest five, which is everything DashboardView's tiles, "Needs attention" and
  "Recent orders" read.
*/
export const GET = handle("staff", async () => {
  const now = new Date();
  const weekStart = startOfWeek(now);
  const [counts, awaitingPayment, revenueThisWeek, catalog, open, latest] = await Promise.all([
    orderCountsByStatus(),
    countAwaitingPayment(),
    paidRevenueBetween(weekStart, now),
    catalogCounts(),
    listOpenOrders(200),
    listLatestOrdersFull(5),
  ]);

  const byStatus: Record<AdminOrderStatus, number> = { new: 0, proof: 0, printing: 0, ready: 0, completed: 0, cancelled: 0 };
  for (const c of counts) byStatus[c.status] = c.n;

  const seen = new Set<string>();
  const orders = [...open, ...latest]
    .filter((o) => (seen.has(o.id) ? false : (seen.add(o.id), true)))
    .sort((a, b) => b.placedAt.getTime() - a.placedAt.getTime())
    .map(toAdminOrder);

  return {
    orders,
    ...catalog,
    byStatus,
    openOrders: byStatus.new + byStatus.proof + byStatus.printing + byStatus.ready,
    newOrders: byStatus.new,
    awaitingPayment,
    revenueThisWeek,
    weekStart: weekStart.toISOString(),
    latestOrders: latest.map(toAdminOrder),
  };
});
