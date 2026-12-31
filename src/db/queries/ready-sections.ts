import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { readySections } from "@/db/schema";

/* The Shop page tiles (ready_sections), edited in the admin under Products for sale → Shop sections */

export const listReadySections = ({ visibleOnly = false } = {}, tx: Tx = db) =>
  tx.query.readySections.findMany({
    where: visibleOnly ? eq(readySections.visible, true) : undefined,
    orderBy: asc(readySections.position),
  });

export const findReadySectionById = (id: string, tx: Tx = db) => tx.query.readySections.findFirst({ where: eq(readySections.id, id) });

export const findReadySectionSlugOwner = async (slug: string, tx: Tx = db) =>
  (await tx.select({ id: readySections.id }).from(readySections).where(eq(readySections.slug, slug)))[0];

export const insertReadySection = async (values: typeof readySections.$inferInsert, tx: Tx = db) =>
  (await tx.insert(readySections).values(values).returning())[0];

export const updateReadySection = async (id: string, values: Partial<typeof readySections.$inferInsert>, tx: Tx = db) =>
  (await tx.update(readySections).set(values).where(eq(readySections.id, id)).returning())[0];

/* products in it keep existing and lose their section (on delete set null) */
export const deleteReadySection = (id: string, tx: Tx = db) => tx.delete(readySections).where(eq(readySections.id, id));

/* ids in their new order; call inside a transaction */
export async function setReadySectionPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(readySections).set({ position }).where(eq(readySections.id, id));
}
