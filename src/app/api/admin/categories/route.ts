import { db } from "@/db";
import { insertCategory, listCategories, productCountByCategory } from "@/db/queries/catalog";
import { listCategorySlugs } from "@/db/queries/admin-catalog-routes";
import { listTypesWithCounts } from "@/db/queries/product-types";
import { assertCategoryFree, categoryInput, loadAdminCategory, resolveCategoryImage, slugOrFromName, syncGroups } from "@/app/api/_lib/admin-catalog";
import { toAdminCategory } from "@/utils/api/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { body, created, handle } from "@/app/api/_lib/http";

/* GET → AdminCategory[] in menu order, with product counts per section and each category's menu items */
export const GET = handle("staff", async () => {
  const [rows, counts, types] = await Promise.all([listCategories(), productCountByCategory(), listTypesWithCounts()]);
  return rows.map((c) => toAdminCategory(c, counts, types));
});

/* POST  CategoryInput → 201 AdminCategory (added at the end of the menu) */
export const POST = handle("staff", async (req) => {
  const input = await body(req, categoryInput);
  const category = await db.transaction(async (tx) => {
    const slug = slugOrFromName(input.slug, input.name);
    await assertCategoryFree(input.name, slug, undefined, tx);
    const image = await resolveCategoryImage(input.image, null, tx);
    const position = (await listCategorySlugs(tx)).length;
    const row = await insertCategory(
      {
        slug,
        name: input.name,
        title: input.title || input.name,
        intro: input.intro,
        art: input.art,
        color: input.color ?? null,
        tone: input.tone,
        image: image ?? null,
        imagePosition: input.imagePosition ?? null,
        highlights: input.highlights ?? [{ art: input.art, tone: input.tone, ...(input.color && { color: input.color }) }],
        visible: input.visible,
        position,
      },
      tx,
    );
    await syncGroups(row.id, input.groups, [], [], tx);
    return loadAdminCategory(slug, tx);
  });
  invalidate(TAGS.catalog);
  return created(category);
});
