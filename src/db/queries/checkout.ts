import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import type { DeliveryOptionId, Tx } from "@/types/db";
import { deliveryOptions, promoCodes } from "@/db/schema";

/* ---------- delivery options ---------- */

export const listDeliveryOptions = ({ activeOnly = true } = {}, tx: Tx = db) =>
  tx.query.deliveryOptions.findMany({
    where: activeOnly ? eq(deliveryOptions.active, true) : undefined,
    orderBy: asc(deliveryOptions.position),
  });

export const findDeliveryOption = (id: DeliveryOptionId, tx: Tx = db) =>
  tx.query.deliveryOptions.findFirst({ where: eq(deliveryOptions.id, id) });

export const updateDeliveryOption = (id: DeliveryOptionId, values: Partial<typeof deliveryOptions.$inferInsert>, tx: Tx = db) =>
  tx.update(deliveryOptions).set(values).where(eq(deliveryOptions.id, id)).returning();

/* ---------- promo codes ---------- */

export const findPromoCode = (code: string, tx: Tx = db) =>
  tx.query.promoCodes.findFirst({ where: eq(promoCodes.code, code.trim().toUpperCase()) });

/* row-locked read inside the checkout transaction, so two orders can't both use the last use */
export const lockPromoCode = async (id: string, tx: Tx) =>
  (await tx.select().from(promoCodes).where(eq(promoCodes.id, id)).for("update"))[0];

export const incrementPromoUse = (id: string, tx: Tx) =>
  tx
    .update(promoCodes)
    .set({ usedCount: sql`${promoCodes.usedCount} + 1` })
    .where(eq(promoCodes.id, id));

export const listPromoCodes = (tx: Tx = db) => tx.query.promoCodes.findMany({ orderBy: desc(promoCodes.createdAt) });

export const insertPromoCode = async (values: typeof promoCodes.$inferInsert, tx: Tx = db) =>
  (await tx.insert(promoCodes).values(values).returning())[0];

export const updatePromoCode = (id: string, values: Partial<typeof promoCodes.$inferInsert>, tx: Tx = db) =>
  tx.update(promoCodes).set(values).where(eq(promoCodes.id, id)).returning();

export const deletePromoCode = (id: string, tx: Tx = db) => tx.delete(promoCodes).where(eq(promoCodes.id, id));
