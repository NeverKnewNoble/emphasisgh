import { db } from "@/db";
import { findTypeById, setTypePositions } from "@/db/queries/product-types";
import { productTypeOrderInput } from "@/app/api/_lib/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { unprocessable } from "@/app/api/_lib/errors";
import { body, handle, noContent } from "@/app/api/_lib/http";

/* PUT { ids } → 204: one section's menu items in their new order (they must share a category and section) */
export const PUT = handle("staff", async (req) => {
  const { ids } = await body(req, productTypeOrderInput);
  await db.transaction(async (tx) => {
    const rows = await Promise.all(ids.map((id) => findTypeById(id, tx)));
    const first = rows[0];
    if (rows.some((r) => !r) || rows.some((r) => r!.categoryId !== first!.categoryId || r!.groupId !== first!.groupId))
      throw unprocessable("The list has changed since this page was opened. Reload it and try again.", { ids: "Reload the page" });
    await setTypePositions(ids, tx);
  });
  invalidate(TAGS.catalog);
  return noContent();
});
