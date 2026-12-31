import { z } from "zod";
import { db } from "@/db";
import { findCategoryBySlug, insertProduct, setProductImages, setProductVariations } from "@/db/queries/catalog";
import { countAdminProducts, listAdminProducts } from "@/db/queries/admin-catalog-routes";
import {
  applyProductType, assertProductSlugFree, checkVariationIds, loadProductDetail, normaliseTiers, planProductType, productInput, resolveCategoryAndGroup,
  resolvePictures, slugOrFromName,
} from "@/app/api/_lib/admin-catalog";
import { toAdminProduct } from "@/utils/api/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { body, created, handle, pageQuery, paged, query } from "@/app/api/_lib/http";

const listQuery = pageQuery.extend({
  category: z.string().trim().min(1).optional(),
  status: z.enum(["published", "draft"]).optional(),
  q: z.string().trim().max(100).optional(),
});

/* GET /api/admin/products?category=&status=&q=&limit=&offset= → AdminProduct[] + page */
export const GET = handle("staff", async (req) => {
  const { category, status, q, limit, offset } = query(req, listQuery);
  let categoryId: string | undefined;
  if (category) {
    const row = await findCategoryBySlug(category);
    if (!row) return paged([], { limit, offset, total: 0 });
    categoryId = row.id;
  }
  const filter = { categoryId, status, q: q || undefined };
  const [rows, total] = await Promise.all([listAdminProducts({ ...filter, limit, offset }), countAdminProducts(filter)]);
  return paged(rows.map(toAdminProduct), { limit, offset, total });
});

/* POST /api/admin/products  ProductInput → 201 product (AdminProduct plus editor fields).
   typeId: the menu item to show it under; left out or null makes it a menu item of its own. */
export const POST = handle("staff", async (req) => {
  const input = await body(req, productInput);
  const product = await db.transaction(async (tx) => {
    const { category, groupId } = await resolveCategoryAndGroup(input.categorySlug, input.groupSlug, tx);
    const slug = slugOrFromName(input.slug, input.name);
    const plan = await planProductType(category.id, category.name, input.typeId ?? null, null, tx);
    await assertProductSlugFree(category.id, slug, undefined, plan.kind === "join" ? plan.type.id : undefined, tx);
    const { tiers, minQuantity } = normaliseTiers(input.tiers, input.minQuantity);
    await checkVariationIds(input.variationIds, tx);
    const photos = await resolvePictures(input.photos, "product_image", [], "photos", tx);

    const row = await insertProduct(
      {
        categoryId: category.id,
        groupId,
        slug,
        name: input.name,
        summary: input.description,
        unitPrice: input.price,
        unitLabel: input.unitLabel,
        minQuantity,
        tiers,
        art: input.art,
        color: input.color ?? null,
        badges: input.badges ?? [],
        highlights: input.highlights ?? [],
        storyTitle: input.storyTitle ?? "",
        story: input.story ?? [],
        specs: input.specs ?? [],
        turnaround: input.turnaround ?? "",
        customSize: input.customSize ?? null,
        status: input.status,
        publishedAt: input.status === "published" ? new Date() : null,
      },
      tx,
    );
    await applyProductType(plan, row, null, tx);
    await setProductVariations(row.id, input.variationIds, tx);
    await setProductImages(row.id, photos, tx);
    return loadProductDetail(row.code, tx);
  });
  invalidate(TAGS.catalog);
  return created(product);
});
