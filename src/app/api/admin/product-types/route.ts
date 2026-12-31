import { z } from "zod";
import { db } from "@/db";
import { findCategoryBySlug, listCategories } from "@/db/queries/catalog";
import { insertType, listTypesWithCounts, nextTypePosition } from "@/db/queries/product-types";
import {
  assertTypeSlugFree,
  loadAdminType,
  productTypeInput,
  resolveTypeGroup,
  resolveTypePicture,
  slugOrFromName,
} from "@/app/api/_lib/admin-catalog";
import { toAdminProductType } from "@/utils/api/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { unprocessable } from "@/app/api/_lib/errors";
import { body, created, handle, query } from "@/app/api/_lib/http";

const listQuery = z.object({ category: z.string().trim().min(1).optional() });

/* GET /api/admin/product-types?category= → AdminProductType[] in order (every category when left out) */
export const GET = handle("staff", async (req) => {
  const { category } = query(req, listQuery);
  const cats = await listCategories();
  const wanted = category ? cats.filter((c) => c.slug === category) : cats;
  if (!wanted.length) return [];
  const rows = await listTypesWithCounts(category ? wanted[0].id : undefined);
  return rows.flatMap((r) => {
    const c = wanted.find((x) => x.id === r.type.categoryId);
    return c ? [toAdminProductType(r, c)] : [];
  });
});

/* POST  ProductTypeInput → 201 AdminProductType, added at the end; 409 { slug } when the address is taken */
export const POST = handle("staff", async (req) => {
  const input = await body(req, productTypeInput);
  const type = await db.transaction(async (tx) => {
    const category = await findCategoryBySlug(input.categorySlug, tx);
    if (!category) throw unprocessable("That category doesn't exist.", { categorySlug: "Choose a category" });
    const groupId = await resolveTypeGroup(category.id, category.name, input.groupSlug, tx);
    const slug = slugOrFromName(input.slug, input.name);
    await assertTypeSlugFree(category.id, slug, undefined, tx);
    const picture = await resolveTypePicture(input.picture, null, tx);
    const row = await insertType(
      {
        categoryId: category.id,
        groupId,
        slug,
        name: input.name,
        intro: input.intro ?? "",
        picture: picture ?? null,
        position: await nextTypePosition(category.id, tx),
      },
      tx,
    );
    return loadAdminType(row.id, tx);
  });
  invalidate(TAGS.catalog);
  return created(type);
});
