import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { payments } from "@/db/schema";

export const insertPayment = async (values: typeof payments.$inferInsert, tx: Tx = db) =>
  (await tx.insert(payments).values(values).returning())[0];

export const findPaymentByReference = (reference: string, tx: Tx = db) =>
  tx.query.payments.findFirst({ where: eq(payments.reference, reference), with: { order: true } });

export const lockPaymentByReference = async (reference: string, tx: Tx) =>
  (await tx.select().from(payments).where(eq(payments.reference, reference)).for("update"))[0];

export const updatePayment = (id: string, values: Partial<typeof payments.$inferInsert>, tx: Tx = db) =>
  tx.update(payments).set(values).where(eq(payments.id, id));

export const listPaymentsForOrder = (orderId: string, tx: Tx = db) =>
  tx.query.payments.findMany({ where: eq(payments.orderId, orderId), orderBy: (p, { desc }) => desc(p.createdAt) });
