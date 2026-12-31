import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, isNull, ne } from "drizzle-orm";
import { db } from "@/db";
import type { ProductFilter, Tx } from "@/types/db";
import { categories, categoryGroups, productImages, productTypes, productVariations, products, variationChoices } from "@/db/schema";
import { typeLinkWith } from "./product-types";

/* the variation sets a product uses, in order, each with its choices in order */
const variationsWithChoices = {
  orderBy: asc(productVariations.position),
  with: { set: { with: { choices: { orderBy: asc(variationChoices.position) } } } },
} as const;

/* a published product as a menu item or shop card needs it */
const cardProducts = {
  where: eq(products.status, "published"),
  orderBy: asc(products.position),
  columns: { id: true, code: true, slug: true, name: true, art: true, color: true, unitPrice: true, unitLabel: true, position: true },
  with: { images: { limit: 1, orderBy: asc(productImages.position) } },
} as const;

/*
  What a group's menu items are built from (utils/catalog.ts groupItems): its product types, each with
  its published products, and the published products that have no type (each is its own item).
*/
export const groupItemsWith = {
  types: {
    orderBy: asc(productTypes.position),
    columns: { id: true, slug: true, name: true, picture: true, position: true },
    with: { products: cardProducts },
  },
  products: { ...cardProducts, where: and(eq(products.status, "published"), isNull(products.typeId)) },
} as const;

/* ---------- categories ---------- */

export const listCategories = ({ visibleOnly = false } = {}, tx: Tx = db) =>
  tx.query.categories.findMany({
    where: visibleOnly ? eq(categories.visible, true) : undefined,
    orderBy: asc(categories.position),
    with: { groups: { orderBy: asc(categoryGroups.position) } },
  });

/* category page: the category, its groups, and each group's types and published products */
export const findCategoryWithProducts = (slug: string, tx: Tx = db) =>
  tx.query.categories.findFirst({
    where: eq(categories.slug, slug),
    with: { groups: { orderBy: asc(categoryGroups.position), with: groupItemsWith } },
  });

export const findCategoryById = (id: string, tx: Tx = db) => tx.query.categories.findFirst({ where: eq(categories.id, id) });

export const findCategoryBySlug = (slug: string, tx: Tx = db) =>
  tx.query.categories.findFirst({ where: eq(categories.slug, slug) });

export const insertCategory = async (values: typeof categories.$inferInsert, tx: Tx = db) =>
  (await tx.insert(categories).values(values).returning())[0];

export const updateCategory = async (id: string, values: Partial<typeof categories.$inferInsert>, tx: Tx = db) =>
  (await tx.update(categories).set(values).where(eq(categories.id, id)).returning())[0];

export const deleteCategory = (id: string, tx: Tx = db) => tx.delete(categories).where(eq(categories.id, id));

/* drag-to-reorder: ids in their new order */
export async function setCategoryPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) {
    await tx.update(categories).set({ position }).where(eq(categories.id, id));
  }
}

export const productCountByCategory = (tx: Tx = db) =>
  tx
    .select({ categoryId: products.categoryId, groupId: products.groupId, n: count() })
    .from(products)
    .groupBy(products.categoryId, products.groupId);

/* ---------- groups ("sections") ---------- */

export const listGroups = (categoryId: string, tx: Tx = db) =>
  tx.query.categoryGroups.findMany({ where: eq(categoryGroups.categoryId, categoryId), orderBy: asc(categoryGroups.position) });

export const insertGroups = async (rows: (typeof categoryGroups.$inferInsert)[], tx: Tx = db) =>
  rows.length ? tx.insert(categoryGroups).values(rows).returning() : [];

export const updateGroup = (id: string, values: Partial<typeof categoryGroups.$inferInsert>, tx: Tx = db) =>
  tx.update(categoryGroups).set(values).where(eq(categoryGroups.id, id));

export async function deleteGroups(ids: string[], tx: Tx = db) {
  if (ids.length) await tx.delete(categoryGroups).where(inArray(categoryGroups.id, ids));
}

/* ---------- products ---------- */

/* product page: everything getProduct() in utils/product.ts builds today */
export const findProductByPath = (categorySlug: string, slug: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: and(
      eq(products.slug, slug),
      inArray(products.categoryId, tx.select({ id: categories.id }).from(categories).where(eq(categories.slug, categorySlug))),
    ),
    with: {
      category: true,
      group: true,
      type: typeLinkWith,
      images: { orderBy: asc(productImages.position) },
      variations: variationsWithChoices,
    },
  });

export const findProductById = (id: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: eq(products.id, id),
    with: {
      category: true,
      group: true,
      type: typeLinkWith,
      images: { orderBy: asc(productImages.position) },
      variations: variationsWithChoices,
    },
  });

/* /admin/products/[id] uses the EMF code in the URL */
export const findProductByCode = (code: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: eq(products.code, code),
    with: {
      category: true,
      group: true,
      type: typeLinkWith,
      images: { orderBy: asc(productImages.position) },
      variations: variationsWithChoices,
    },
  });

/* admin products list */
export const listProducts = ({ categoryId, status, q, limit = 50, offset = 0 }: ProductFilter = {}, tx: Tx = db) =>
  tx.query.products.findMany({
    where: and(
      categoryId ? eq(products.categoryId, categoryId) : undefined,
      status ? eq(products.status, status) : undefined,
      q ? ilike(products.name, `%${q}%`) : undefined,
    ),
    orderBy: desc(products.updatedAt),
    limit,
    offset,
    with: {
      category: { columns: { slug: true, name: true } },
      group: { columns: { name: true } },
      variations: { columns: { setId: true } },
    },
  });

export const countProducts = async (where: { status?: "published" | "draft" } = {}, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(products).where(where.status ? eq(products.status, where.status) : undefined))[0].n;

export const insertProduct = async (values: typeof products.$inferInsert, tx: Tx = db) =>
  (await tx.insert(products).values(values).returning())[0];

export const updateProduct = async (id: string, values: Partial<typeof products.$inferInsert>, tx: Tx = db) =>
  (await tx.update(products).set(values).where(eq(products.id, id)).returning())[0];

export const setProductsStatus = (ids: string[], status: "published" | "draft", tx: Tx = db) =>
  tx
    .update(products)
    .set({ status, publishedAt: status === "published" ? new Date() : null })
    .where(inArray(products.id, ids));

export const deleteProducts = (ids: string[], tx: Tx = db) => tx.delete(products).where(inArray(products.id, ids));

export const slugTaken = async (categoryId: string, slug: string, exceptId?: string, tx: Tx = db) => {
  const row = await tx.query.products.findFirst({
    where: and(eq(products.categoryId, categoryId), eq(products.slug, slug)),
    columns: { id: true },
  });
  return !!row && row.id !== exceptId;
};

/* replace the product's variation sets with this ordered list */
export async function setProductVariations(productId: string, setIds: string[], tx: Tx = db) {
  await tx.delete(productVariations).where(eq(productVariations.productId, productId));
  if (setIds.length) {
    await tx.insert(productVariations).values(setIds.map((setId, position) => ({ productId, setId, position })));
  }
}

/* replace the product's photos with this ordered list */
export async function setProductImages(productId: string, images: { url: string; alt?: string }[], tx: Tx = db) {
  await tx.delete(productImages).where(eq(productImages.productId, productId));
  if (images.length) {
    await tx
      .insert(productImages)
      .values(images.map((img, position) => ({ productId, url: img.url, alt: img.alt ?? "", position })));
  }
}

/* other published products in the same group, for "related products" */
export const listRelatedProducts = (productId: string, groupId: string, limit = 8, tx: Tx = db) =>
  tx.query.products.findMany({
    where: and(eq(products.groupId, groupId), eq(products.status, "published"), ne(products.id, productId)),
    orderBy: asc(products.position),
    limit,
  });

/* every published category/item pair, for generateStaticParams and the sitemap */
export const listProductPaths = (tx: Tx = db) =>
  tx
    .select({ category: categories.slug, item: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.status, "published"), eq(categories.visible, true)));
