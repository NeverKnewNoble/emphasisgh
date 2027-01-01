import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import type { AdminProductFilter, Tx } from "@/types/db";
import { categories, categoryGroups, productImages, productVariations, products, uploads, variationSets } from "@/db/schema";

/* Extra queries for the admin catalogue routes (products, categories, variations). */

const productWhere = ({ categoryId, status, q }: AdminProductFilter) =>
  and(
    categoryId ? eq(products.categoryId, categoryId) : undefined,
    status ? eq(products.status, status) : undefined,
    q ? or(ilike(products.name, `%${q}%`), ilike(products.code, `%${q}%`)) : undefined,
  );

/* admin products list: variation ids in display order */
export const listAdminProducts = (filter: AdminProductFilter & { limit: number; offset: number }, tx: Tx = db) =>
  tx.query.products.findMany({
    where: productWhere(filter),
    orderBy: [desc(products.updatedAt), asc(products.code)],
    limit: filter.limit,
    offset: filter.offset,
    with: {
      category: { columns: { slug: true, name: true } },
      group: { columns: { slug: true, name: true } },
      variations: { columns: { setId: true }, orderBy: asc(productVariations.position) },
    },
  });

export const countAdminProducts = async (filter: AdminProductFilter, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(products).where(productWhere(filter)))[0].n;

/* product with what the admin product mapper needs */
export const findAdminProductByCode = (code: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: eq(products.code, code),
    with: {
      category: { columns: { slug: true, name: true } },
      group: { columns: { slug: true, name: true } },
      variations: { columns: { setId: true }, orderBy: asc(productVariations.position) },
      images: { orderBy: asc(productImages.position) },
    },
  });

export const findProductIdsByCodes = (codes: string[], tx: Tx = db) =>
  codes.length
    ? tx.select({ id: products.id, code: products.code }).from(products).where(inArray(products.code, codes))
    : Promise.resolve([]);

/* publish / unpublish only the ones whose status actually changes; returns how many changed */
export const setStatusByCodes = async (codes: string[], status: "published" | "draft", tx: Tx = db) =>
  codes.length
    ? (
        await tx
          .update(products)
          .set({ status, publishedAt: status === "published" ? new Date() : null })
          .where(and(inArray(products.code, codes), ne(products.status, status)))
          .returning({ id: products.id })
      ).length
    : 0;

/* every photo and video URL of these products: read before a delete, since the rows cascade away */
export const listProductFileUrlsByCodes = async (codes: string[], tx: Tx = db) => {
  if (!codes.length) return [];
  const rows = await tx.query.products.findMany({
    where: inArray(products.code, codes),
    columns: { videoUrl: true },
    with: { images: { columns: { url: true } } },
  });
  return rows.flatMap((p) => [...p.images.map((i) => i.url), ...(p.videoUrl ? [p.videoUrl] : [])]);
};

export const deleteProductsByCodes = async (codes: string[], tx: Tx = db) =>
  codes.length
    ? (await tx.delete(products).where(inArray(products.code, codes)).returning({ id: products.id })).length
    : 0;

/* confirmed uploads with one of these public URLs */
export const findConfirmedUploadsByUrl = (urls: string[], tx: Tx = db) =>
  urls.length
    ? tx.query.uploads.findMany({ where: and(inArray(uploads.url, urls), eq(uploads.confirmed, true)) })
    : Promise.resolve([]);

/* ---------- categories ---------- */

export const findCategoryWithGroups = (slug: string, tx: Tx = db) =>
  tx.query.categories.findFirst({
    where: eq(categories.slug, slug),
    with: { groups: { orderBy: asc(categoryGroups.position) } },
  });

export const listCategorySlugs = (tx: Tx = db) =>
  tx.select({ id: categories.id, slug: categories.slug, name: categories.name }).from(categories).orderBy(asc(categories.position));

/* another category already using this name (case-insensitive) or slug */
export const findCategoryClash = (name: string, slug: string, exceptId: string | undefined, tx: Tx = db) =>
  tx.query.categories.findFirst({
    where: and(
      sql`(lower(${categories.name}) = lower(${name}) or ${categories.slug} = ${slug})`,
      exceptId ? ne(categories.id, exceptId) : undefined,
    ),
    columns: { id: true, name: true, slug: true },
  });

export const countProductsInCategory = async (categoryId: string, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(products).where(eq(products.categoryId, categoryId)))[0].n;

export const productCountByGroup = (categoryId: string, tx: Tx = db) =>
  tx
    .select({ groupId: products.groupId, n: count() })
    .from(products)
    .where(eq(products.categoryId, categoryId))
    .groupBy(products.groupId);

export const moveGroupProducts = (fromGroupIds: string[], toGroupId: string | null, tx: Tx = db) =>
  fromGroupIds.length
    ? tx.update(products).set({ groupId: toGroupId }).where(inArray(products.groupId, fromGroupIds))
    : Promise.resolve();

/* slugs that exist in both categories (would clash after moving products across) */
export const clashingProductSlugs = async (fromCategoryId: string, toCategoryId: string, tx: Tx = db) => {
  const target = tx.select({ slug: products.slug }).from(products).where(eq(products.categoryId, toCategoryId));
  const rows = await tx
    .select({ slug: products.slug })
    .from(products)
    .where(and(eq(products.categoryId, fromCategoryId), inArray(products.slug, target)));
  return rows.map((r) => r.slug);
};

export const moveCategoryProducts = (fromCategoryId: string, toCategoryId: string, tx: Tx = db) =>
  tx.update(products).set({ categoryId: toCategoryId, groupId: null }).where(eq(products.categoryId, fromCategoryId));

/* ---------- variations ---------- */

/* keys of the other variation sets on each product that uses this set */
export const siblingSetKeys = (setId: string, tx: Tx = db) =>
  tx
    .select({ productId: productVariations.productId, key: variationSets.key })
    .from(productVariations)
    .innerJoin(variationSets, eq(variationSets.id, productVariations.setId))
    .where(
      and(
        inArray(
          productVariations.productId,
          tx.select({ id: productVariations.productId }).from(productVariations).where(eq(productVariations.setId, setId)),
        ),
        ne(productVariations.setId, setId),
      ),
    );
