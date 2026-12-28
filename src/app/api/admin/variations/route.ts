import { db } from "@/db";
import { findVariationSet, insertVariationSet, replaceChoices } from "@/db/queries/variations";
import { listVariationSetsWithUsage, prepareChoices, slugOrFromName, variationInput } from "@/app/api/_lib/admin-catalog";
import { toVariationSet } from "@/utils/api/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { body, created, handle } from "@/app/api/_lib/http";

/* GET → VariationSet[] with productCount and categories */
export const GET = handle("staff", async () => listVariationSetsWithUsage());

/* POST  VariationInput → 201 VariationSet */
export const POST = handle("staff", async (req) => {
  const input = await body(req, variationInput);
  const key = slugOrFromName(input.key, input.name, "key");
  const choices = prepareChoices(input.display, input.choices);
  const set = await db.transaction(async (tx) => {
    const row = await insertVariationSet({ key, name: input.name, display: input.display, required: input.required }, tx);
    await replaceChoices(row.id, choices, tx);
    return (await findVariationSet(row.id, tx))!;
  });
  invalidate(TAGS.catalog);
  return created(toVariationSet(set));
});
