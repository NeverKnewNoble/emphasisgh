import { countOrdersFiltered, listOrdersFiltered } from "@/db/queries/orders-routes";
import { handle, pageQuery, paged, query } from "../../_lib/http";
import { adminOrderFilterQuery } from "../../_lib/orders";
import { toAdminOrder, toOrderListFilter } from "@/utils/api/orders";

/* GET /api/admin/orders?status=new,proof&payment=unpaid&q=&from=&to=&limit=&offset= */
export const GET = handle("staff", async (req) => {
  const { limit, offset, ...rest } = query(req, adminOrderFilterQuery.extend(pageQuery.shape));
  const filter = toOrderListFilter(rest);
  const [rows, total] = await Promise.all([listOrdersFiltered({ ...filter, limit, offset }), countOrdersFiltered(filter)]);
  return paged(rows.map(toAdminOrder), { limit, offset, total });
});
