import { listOrdersForUser } from "@/db/queries/orders";
import { handle } from "../../_lib/http";
import { toCustomerOrder } from "@/utils/api/orders";

/* GET /api/account/orders: the signed-in shopper's orders, newest first (types/account.ts Order) */
export const GET = handle("user", async (_req, _ctx, viewer) => {
  const rows = await listOrdersForUser(viewer.id);
  return rows.map(toCustomerOrder);
});
