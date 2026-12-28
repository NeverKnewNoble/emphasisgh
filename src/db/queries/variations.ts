import "server-only";
import { asc, countDistinct, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { categories, productVariations, products, variationChoices, variationSets } from "@/db/schema";

export const listVariationSets = (tx: Tx = db) =>
  tx.query.variationSets.findMany({
    orderBy: asc(variationSets.name),
    with: { choices: { orderBy: asc(variationChoices.position) } },
  });

/* "Used by N products in Clothing, Mugs" on /admin/variations */
export const variationUsage = (tx: Tx = db) =>
  tx
    .select({
      setId: productVariations.setId,
      productCount: countDistinct(productVariations.productId),
      categories: sql<string[]>`array_agg(distinct ${categories.name})`,
    })
    .from(productVariations)
    .innerJoin(products, eq(products.id, productVariations.productId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .groupBy(productVariations.setId);

export const findVariationSet = (id: string, tx: Tx = db) =>
  tx.query.variationSets.findFirst({
    where: eq(variationSets.id, id),
    with: { choices: { orderBy: asc(variationChoices.position) } },
  });

export const findVariationSetsByIds = async (ids: string[], tx: Tx = db) =>
  ids.length
    ? tx.query.variationSets.findMany({
        where: inArray(variationSets.id, ids),
        with: { choices: { orderBy: asc(variationChoices.position) } },
      })
    : [];

export const insertVariationSet = async (values: typeof variationSets.$inferInsert, tx: Tx = db) =>
  (await tx.insert(variationSets).values(values).returning())[0];

export const updateVariationSet = (id: string, values: Partial<typeof variationSets.$inferInsert>, tx: Tx = db) =>
  tx.update(variationSets).set(values).where(eq(variationSets.id, id));

/* replace every choice in a set, in this order */
export async function replaceChoices(
  setId: string,
  choices: Omit<typeof variationChoices.$inferInsert, "setId" | "position">[],
  tx: Tx = db,
) {
  await tx.delete(variationChoices).where(eq(variationChoices.setId, setId));
  if (choices.length) {
    await tx.insert(variationChoices).values(choices.map((c, position) => ({ ...c, setId, position })));
  }
}

export const productsUsingSet = (setId: string, tx: Tx = db) =>
  tx
    .select({ id: products.id, code: products.code, name: products.name })
    .from(productVariations)
    .innerJoin(products, eq(products.id, productVariations.productId))
    .where(eq(productVariations.setId, setId));

export const deleteVariationSet = (id: string, tx: Tx = db) => tx.delete(variationSets).where(eq(variationSets.id, id));
