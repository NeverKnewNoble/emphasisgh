import { z } from "zod";
import { db } from "@/db";
import { setCategoryPositions } from "@/db/queries/catalog";
import { listCategorySlugs } from "@/db/queries/admin-catalog-routes";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { unprocessable } from "@/app/api/_lib/errors";
import { body, handle, noContent } from "@/app/api/_lib/http";

const orderInput = z.object({
  slugs: z
    .array(z.string().trim().min(1))
    .min(1)
    .max(200)
    .refine((s) => new Set(s).size === s.length, "A category is listed twice"),
});

/* PUT { slugs } → 204. Categories left out keep their order after the ones sent. */
export const PUT = handle("staff", async (req) => {
  const { slugs } = await body(req, orderInput);
  await db.transaction(async (tx) => {
    const all = await listCategorySlugs(tx);
    const unknown = slugs.filter((s) => !all.some((c) => c.slug === s));
    if (unknown.length) throw unprocessable("Some categories no longer exist. Reload the page.", { slugs: unknown.join(", ") });
    const ids = [
      ...slugs.map((s) => all.find((c) => c.slug === s)!.id),
      ...all.filter((c) => !slugs.includes(c.slug)).map((c) => c.id),
    ];
    await setCategoryPositions(ids, tx);
  });
  invalidate(TAGS.catalog);
  return noContent();
});
