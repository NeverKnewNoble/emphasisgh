import "server-only";
import { and, asc, count, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { categories, productImages, productTypes, products } from "@/db/schema";

/* Product types: the menu items inside a group (Banners → "Backdrop banners"), each holding products. */

/*
  How many published products a type holds, as a column on a product_types read.
  In relational queries drizzle swaps the type's columns for its alias, so this works under `with`.
*/
export const publishedCountSql = () =>
  sql<number>`(select count(*)::int from "products" as "pc" where "pc"."type_id" = ${productTypes.id} and "pc"."status" = 'published')`;

/* the same counts for a select from product_types alone, where drizzle leaves column names unqualified
   (an unqualified "id" inside the subquery would mean the product's id) */
const typeIdRef = sql.raw(`"product_types"."id"`);

/* the type's address info and published count, for productHref */
export const typeLinkWith = {
  columns: { slug: true, name: true },
  extras: { publishedCount: publishedCountSql().as("published_count") },
} as const;

/* ---------- shop ---------- */

/* a type's list page: the type, its category and group, and its published products in order */
export const findTypePage = (categorySlug: string, typeSlug: string, tx: Tx = db) =>
  tx.query.productTypes.findFirst({
    where: and(
      eq(productTypes.slug, typeSlug),
      inArray(productTypes.categoryId, tx.select({ id: categories.id }).from(categories).where(eq(categories.slug, categorySlug))),
    ),
    with: {
      category: { columns: { slug: true, name: true, visible: true } },
      group: { columns: { slug: true, name: true } },
      products: {
        where: eq(products.status, "published"),
        orderBy: asc(products.position),
        columns: { id: true, slug: true, name: true, summary: true, art: true, color: true, unitPrice: true },
        with: { images: { limit: 1, orderBy: asc(productImages.position) } },
      },
    },
  });

/* category/type/product slugs of published products in types with 2+ published products (visible categories) */
export const listTypedProductPaths = (tx: Tx = db) =>
  tx
    .select({ category: categories.slug, type: productTypes.slug, product: products.slug })
    .from(products)
    .innerJoin(productTypes, eq(productTypes.id, products.typeId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.status, "published"), eq(categories.visible, true), sql`${publishedCountSql()} >= 2`));

/* ---------- admin ---------- */

/* types in order (all, or one category's), with how many products (any status) and published ones each holds */
export const listTypesWithCounts = (categoryId?: string, tx: Tx = db) =>
  tx
    .select({
      type: productTypes,
      productCount: sql<number>`(select count(*)::int from "products" as "pa" where "pa"."type_id" = ${typeIdRef})`,
      publishedCount: sql<number>`(select count(*)::int from "products" as "pc" where "pc"."type_id" = ${typeIdRef} and "pc"."status" = 'published')`,
    })
    .from(productTypes)
    .where(categoryId ? eq(productTypes.categoryId, categoryId) : undefined)
    .orderBy(asc(productTypes.position), asc(productTypes.name));

export const findTypeById = (id: string, tx: Tx = db) => tx.query.productTypes.findFirst({ where: eq(productTypes.id, id) });

export const insertType = async (values: typeof productTypes.$inferInsert, tx: Tx = db) =>
  (await tx.insert(productTypes).values(values).returning())[0];

export const updateType = async (id: string, values: Partial<typeof productTypes.$inferInsert>, tx: Tx = db) =>
  (await tx.update(productTypes).set(values).where(eq(productTypes.id, id)).returning())[0];

export const deleteType = (id: string, tx: Tx = db) => tx.delete(productTypes).where(eq(productTypes.id, id));

export const countProductsInType = async (typeId: string, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(products).where(eq(products.typeId, typeId)))[0].n;

/* drag-to-reorder: ids in their new order */
export async function setTypePositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) {
    await tx.update(productTypes).set({ position, updatedAt: new Date() }).where(eq(productTypes.id, id));
  }
}

/* the next position at the end of a group (or of the category when no group) */
export const nextTypePosition = async (categoryId: string, tx: Tx = db) =>
  (
    await tx
      .select({ n: sql<number>`coalesce(max(${productTypes.position}), -1)::int + 1` })
      .from(productTypes)
      .where(eq(productTypes.categoryId, categoryId))
  )[0].n;

/* another type in the category with this slug */
export const typeSlugTaken = async (categoryId: string, slug: string, exceptId: string | undefined, tx: Tx = db) =>
  !!(await tx.query.productTypes.findFirst({
    where: and(eq(productTypes.categoryId, categoryId), eq(productTypes.slug, slug), exceptId ? ne(productTypes.id, exceptId) : undefined),
    columns: { id: true },
  }));

/* a product in the category with this slug that is not in the given type (its address would clash) */
export const productSlugOutsideType = (categoryId: string, slug: string, typeId: string | undefined, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: and(
      eq(products.categoryId, categoryId),
      eq(products.slug, slug),
      typeId ? sql`${products.typeId} is distinct from ${typeId}` : undefined,
    ),
    columns: { id: true, name: true },
  });

/* move a type's products to another group with it */
export const setTypeProductsGroup = (typeId: string, groupId: string | null, tx: Tx = db) =>
  tx.update(products).set({ groupId }).where(eq(products.typeId, typeId));
