import "server-only";
import { and, count, desc, eq, notInArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import type { ApplicationStatus, MessageStatus, Positioned, Tx } from "@/types/db";
import {
  contactMessages, heroSlides, promoCodes, readyItemSizes, readyItems, trainingApplications, trainingCourses,
} from "@/db/schema";

/* Extra queries for the admin content routes (src/app/api/admin/*) and the public forms. */

/* the position after the last row, so a new row goes to the end of its list */
export async function nextPosition(table: Positioned, tx: Tx = db): Promise<number> {
  const [row] = await tx
    .select({ n: sql<number>`coalesce(max(${table.position}), -1) + 1`.mapWith(Number) })
    .from(table as typeof heroSlides);
  return row?.n ?? 0;
}

/* every id of a positioned table, for checking a reorder list */
export async function allIds(table: Positioned, tx: Tx = db): Promise<string[]> {
  const rows = await tx.select({ id: table.id }).from(table as typeof heroSlides);
  return rows.map((r) => r.id);
}

/* ---------- ready items ---------- */

export const findReadyItemSlugOwner = async (slug: string, tx: Tx = db) =>
  (await tx.select({ id: readyItems.id }).from(readyItems).where(eq(readyItems.slug, slug)))[0];

export const listReadySizeIds = async (itemId: string, tx: Tx = db) =>
  (await tx.select({ id: readyItemSizes.id }).from(readyItemSizes).where(eq(readyItemSizes.itemId, itemId))).map((r) => r.id);

/*
  Saves an item's sizes in list order, keeping the row (and so the cart lines that point at
  it) of every size whose id is given; sizes left out are deleted, sizes without an id are added.
  Call inside a transaction.
*/
export async function syncReadySizes(
  itemId: string,
  sizes: (Omit<typeof readyItemSizes.$inferInsert, "itemId" | "position" | "id"> & { id?: string })[],
  tx: Tx = db,
) {
  const keep = sizes.map((s) => s.id).filter((id): id is string => !!id);
  await tx
    .delete(readyItemSizes)
    .where(and(eq(readyItemSizes.itemId, itemId), keep.length ? notInArray(readyItemSizes.id, keep) : undefined));
  for (const [position, { id, ...s }] of sizes.entries()) {
    if (id) await tx.update(readyItemSizes).set({ ...s, position }).where(and(eq(readyItemSizes.id, id), eq(readyItemSizes.itemId, itemId)));
    else await tx.insert(readyItemSizes).values({ ...s, itemId, position });
  }
}

/* ---------- training ---------- */

export async function listApplicationsPage(
  f: { courseId?: string; status?: ApplicationStatus; limit: number; offset: number },
  tx: Tx = db,
) {
  const where = and(
    f.courseId ? eq(trainingApplications.courseId, f.courseId) : undefined,
    f.status ? eq(trainingApplications.status, f.status) : undefined,
  );
  const [rows, [{ total }]] = await Promise.all([
    tx.query.trainingApplications.findMany({
      where,
      orderBy: desc(trainingApplications.createdAt),
      limit: f.limit,
      offset: f.offset,
    }),
    tx.select({ total: count() }).from(trainingApplications).where(where),
  ]);
  return { rows, total };
}

export const findTrainingApplication = (id: string, tx: Tx = db) =>
  tx.query.trainingApplications.findFirst({ where: eq(trainingApplications.id, id) });

export const setTrainingApplicationStatus = async (id: string, status: ApplicationStatus, tx: Tx = db) =>
  (await tx.update(trainingApplications).set({ status }).where(eq(trainingApplications.id, id)).returning())[0];

/* one place fewer, never below zero; courses with no seat count are left alone */
export const takeTrainingSeat = (courseId: string, tx: Tx = db) =>
  tx
    .update(trainingCourses)
    .set({ seats: sql`greatest(${trainingCourses.seats} - 1, 0)` })
    .where(and(eq(trainingCourses.id, courseId), sql`${trainingCourses.seats} is not null`));

/* ---------- contact messages ---------- */

export async function listMessagesPage(f: { status?: MessageStatus; limit: number; offset: number }, tx: Tx = db) {
  const where: SQL | undefined = f.status ? eq(contactMessages.status, f.status) : undefined;
  const [rows, [{ total }]] = await Promise.all([
    tx.query.contactMessages.findMany({ where, orderBy: desc(contactMessages.createdAt), limit: f.limit, offset: f.offset }),
    tx.select({ total: count() }).from(contactMessages).where(where),
  ]);
  return { rows, total };
}

export const setContactMessageStatus = async (id: string, status: MessageStatus, tx: Tx = db) =>
  (await tx.update(contactMessages).set({ status }).where(eq(contactMessages.id, id)).returning())[0];

/* ---------- reorder ---------- */

/* true when ids is exactly the set of rows in the table (same length, no repeats, none missing) */
export async function isFullOrder(table: Positioned, ids: string[], tx: Tx = db) {
  if (new Set(ids).size !== ids.length) return false;
  const existing = new Set(await allIds(table, tx));
  return existing.size === ids.length && ids.every((id) => existing.has(id));
}

/* ---------- promo codes ---------- */

export const findPromoCodeById = (id: string, tx: Tx = db) => tx.query.promoCodes.findFirst({ where: eq(promoCodes.id, id) });
