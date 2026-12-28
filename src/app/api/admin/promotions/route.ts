import { db } from "@/db";
import { insertPromoDeal, listPromoDeals } from "@/db/queries/content";
import { nextPosition } from "@/db/queries/content-routes";
import { promoDeals } from "@/db/schema";
import { promoDealInput } from "@/app/api/_lib/content";
import { toPromoDeal } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { body, created, handle } from "@/app/api/_lib/http";

/* Every deal, active or not */
export const GET = handle("staff", async () => (await listPromoDeals()).map(toPromoDeal));

export const POST = handle("staff", async (req) => {
  const input = await body(req, promoDealInput);
  const deal = await db.transaction(async (tx) =>
    insertPromoDeal({ ...input, position: await nextPosition(promoDeals, tx) }, tx),
  );
  invalidate(TAGS.site);
  return created(toPromoDeal(deal));
});
