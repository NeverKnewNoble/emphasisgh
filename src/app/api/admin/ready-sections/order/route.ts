import { setReadySectionPositions } from "@/db/queries/ready-sections";
import { readySections } from "@/db/schema";
import { idsInput, saveOrder } from "@/app/api/_lib/content";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { body, handle, noContent } from "@/app/api/_lib/http";

/* { ids }: every section once, in the new order (the Shop page groups them by heading in this order) */
export const PUT = handle("staff", async (req) => {
  const { ids } = await body(req, idsInput);
  await saveOrder(readySections, ids, setReadySectionPositions);
  invalidate(TAGS.ready, TAGS.site);
  return noContent();
});
