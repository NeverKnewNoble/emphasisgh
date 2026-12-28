import "server-only";
import { and, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { uploads } from "@/db/schema";

export const insertUpload = async (v: typeof uploads.$inferInsert, tx: Tx = db) => (await tx.insert(uploads).values(v).returning())[0];
export const confirmUpload = (id: string, tx: Tx = db) => tx.update(uploads).set({ confirmed: true }).where(eq(uploads.id, id)).returning();
export const findUploads = (ids: string[], tx: Tx = db) =>
  ids.length ? tx.query.uploads.findMany({ where: inArray(uploads.id, ids) }) : Promise.resolve([]);
/* started but never finished, for the cleanup job */
export const listStaleUploads = (before: Date, tx: Tx = db) =>
  tx.query.uploads.findMany({ where: and(eq(uploads.confirmed, false), lt(uploads.createdAt, before)) });
export const deleteUploads = (ids: string[], tx: Tx = db) => tx.delete(uploads).where(inArray(uploads.id, ids));
