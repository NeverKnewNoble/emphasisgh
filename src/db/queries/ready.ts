import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { readyItemSizes, readyItems } from "@/db/schema";

export const listReadyItems = ({ activeOnly = false, featuredOnly = false } = {}, tx: Tx = db) =>
  tx.query.readyItems.findMany({
    where: and(activeOnly ? eq(readyItems.active, true) : undefined, featuredOnly ? eq(readyItems.featured, true) : undefined),
    orderBy: asc(readyItems.position),
    with: { sizes: { orderBy: asc(readyItemSizes.position) } },
  });

export const findReadyItemBySlug = (slug: string, tx: Tx = db) =>
  tx.query.readyItems.findFirst({ where: eq(readyItems.slug, slug), with: { sizes: { orderBy: asc(readyItemSizes.position) } } });

export const findReadyItemById = (id: string, tx: Tx = db) =>
  tx.query.readyItems.findFirst({ where: eq(readyItems.id, id), with: { sizes: { orderBy: asc(readyItemSizes.position) } } });

export const insertReadyItem = async (values: typeof readyItems.$inferInsert, tx: Tx = db) =>
  (await tx.insert(readyItems).values(values).returning())[0];

export const updateReadyItem = async (id: string, values: Partial<typeof readyItems.$inferInsert>, tx: Tx = db) =>
  (await tx.update(readyItems).set(values).where(eq(readyItems.id, id)).returning())[0];

/* delete then re-insert, in list order; call inside a transaction */
export async function replaceReadySizes(
  itemId: string,
  sizes: Omit<typeof readyItemSizes.$inferInsert, "itemId" | "position">[],
  tx: Tx = db,
) {
  await tx.delete(readyItemSizes).where(eq(readyItemSizes.itemId, itemId));
  if (sizes.length) await tx.insert(readyItemSizes).values(sizes.map((s, position) => ({ ...s, itemId, position })));
}

export const deleteReadyItem = (id: string, tx: Tx = db) => tx.delete(readyItems).where(eq(readyItems.id, id));

/* ids in their new order; call inside a transaction */
export async function setReadyItemPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(readyItems).set({ position }).where(eq(readyItems.id, id));
}
