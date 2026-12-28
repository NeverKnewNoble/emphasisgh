import { listOrdersForExport } from "@/db/queries/orders-routes";
import { handle, query } from "../../../_lib/http";
import { adminOrderFilterQuery } from "../../../_lib/orders";
import { displayPhone } from "@/utils/api/phone";
import { csvCell, ORDER_EXPORT_HEADER, toOrderListFilter } from "@/utils/api/orders";

/* GET /api/admin/orders/export: CSV, one row per order line, same filters as the list */
export const GET = handle("staff", async (req) => {
  const filter = toOrderListFilter(query(req, adminOrderFilterQuery));
  const rows = await listOrdersForExport(filter);
  const lines = [ORDER_EXPORT_HEADER.map(csvCell).join(",")];
  for (const o of rows) {
    const base = [o.number, o.placedAt.toISOString(), o.customerName, displayPhone(o.customerPhone), o.customerEmail ?? ""];
    const tail = [o.total, o.status, o.paymentStatus, o.paymentMethod, o.fulfilment];
    const items = o.items.length ? o.items : [null];
    for (const i of items) {
      const line = i
        ? [i.name, i.options.map((x) => `${x.label}: ${x.value}`).join("; "), i.quantity, i.lineTotal]
        : ["", "", 0, 0];
      lines.push([...base, ...line, ...tail].map(csvCell).join(","));
    }
  }
  const stamp = new Date().toISOString().slice(0, 10);
  /* BOM so Excel reads the cedi sign and names as UTF-8 */
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
