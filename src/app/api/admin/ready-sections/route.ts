import { db } from "@/db";
import { nextPosition } from "@/db/queries/content-routes";
import { findReadySectionSlugOwner, insertReadySection, listReadySections } from "@/db/queries/ready-sections";
import { readySections } from "@/db/schema";
import { readySectionInput } from "@/app/api/_lib/content";
import { readySectionRow, toReadySection } from "@/utils/api/content";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { conflict } from "@/app/api/_lib/errors";
import { body, created, handle } from "@/app/api/_lib/http";

const TAKEN = "Another section already uses this web address.";

/* Every Shop page section (tile), hidden ones included, in position order */
export const GET = handle("staff", async () => (await listReadySections()).map(toReadySection));

/* ReadySectionInput → 201 ReadySection, added at the end; 409 { slug } when the web address is taken */
export const POST = handle("staff", async (req) => {
  const input = await body(req, readySectionInput);
  const section = await db.transaction(async (tx) => {
    if (await findReadySectionSlugOwner(input.slug, tx)) throw conflict(TAKEN, { slug: TAKEN });
    return insertReadySection({ ...readySectionRow(input), position: await nextPosition(readySections, tx) }, tx);
  });
  invalidate(TAGS.ready, TAGS.site);
  return created(toReadySection(section));
});
