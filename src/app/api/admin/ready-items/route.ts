import { db } from "@/db";
import { findReadyItemSlugOwner, nextPosition, syncReadySizes } from "@/db/queries/content-routes";
import { findReadyItemById, insertReadyItem, listReadyItems } from "@/db/queries/ready";
import { findReadySectionById } from "@/db/queries/ready-sections";
import { readyItems } from "@/db/schema";
import { readyItemInput } from "@/app/api/_lib/content";
import { readyItemRow, readySizeRows, toReadyItem } from "@/utils/api/content";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { conflict, unprocessable } from "@/app/api/_lib/errors";
import { body, created, handle } from "@/app/api/_lib/http";

/* Every ready-made item, active or not */
export const GET = handle("staff", async () => (await listReadyItems()).map(toReadyItem));

export const POST = handle("staff", async (req) => {
  const input = await body(req, readyItemInput);
  const item = await db.transaction(async (tx) => {
    if (await findReadyItemSlugOwner(input.slug, tx))
      throw conflict("Another product already uses this web address.", { slug: "Another product already uses this web address." });
    if (input.sectionId && !(await findReadySectionById(input.sectionId, tx)))
      throw unprocessable("That section was deleted. Choose another one.", { sectionId: "That section was deleted. Choose another one." });
    const row = await insertReadyItem({ ...readyItemRow(input), position: await nextPosition(readyItems, tx) }, tx);
    await syncReadySizes(row.id, readySizeRows(input, []), tx);
    return (await findReadyItemById(row.id, tx))!;
  });
  invalidate(TAGS.ready, TAGS.site);
  return created(toReadyItem(item));
});
