import { setPromoDealPositions } from "@/db/queries/content";
import { promoDeals } from "@/db/schema";
import { idsInput, saveOrder } from "@/app/api/_lib/content";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { body, handle, noContent } from "@/app/api/_lib/http";

export const PUT = handle("staff", async (req) => {
  const { ids } = await body(req, idsInput);
  await saveOrder(promoDeals, ids, setPromoDealPositions);
  invalidate(TAGS.site);
  return noContent();
});
