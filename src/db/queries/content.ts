import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import type { SettingKey, SiteSettings, Tx } from "@/types/db";
import {
  contactMessages, heroSlides, promoDeals, siteSettings, trainingApplications, trainingCourses,
} from "@/db/schema";

/* ---------- settings ---------- */

export async function getSetting<K extends SettingKey>(key: K, tx: Tx = db): Promise<SiteSettings[K] | undefined> {
  const row = await tx.query.siteSettings.findFirst({ where: eq(siteSettings.key, key) });
  return row?.value as SiteSettings[K] | undefined;
}

export async function getSettings<K extends SettingKey>(keys: K[], tx: Tx = db): Promise<Partial<Pick<SiteSettings, K>>> {
  if (!keys.length) return {};
  const rows = await tx.query.siteSettings.findMany({ where: inArray(siteSettings.key, keys) });
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<Pick<SiteSettings, K>>;
}

export const putSetting = <K extends SettingKey>(key: K, value: SiteSettings[K], updatedBy?: string, tx: Tx = db) =>
  tx
    .insert(siteSettings)
    .values({ key, value, updatedBy })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedBy, updatedAt: new Date() } });

export const deleteSetting = (key: SettingKey, tx: Tx = db) => tx.delete(siteSettings).where(eq(siteSettings.key, key));

/* ---------- hero slides ---------- */

export const listHeroSlides = ({ visibleOnly = false } = {}, tx: Tx = db) =>
  tx.query.heroSlides.findMany({
    where: visibleOnly ? eq(heroSlides.hidden, false) : undefined,
    orderBy: asc(heroSlides.position),
  });
export const findHeroSlide = (id: string, tx: Tx = db) => tx.query.heroSlides.findFirst({ where: eq(heroSlides.id, id) });
export const insertHeroSlide = async (v: typeof heroSlides.$inferInsert, tx: Tx = db) =>
  (await tx.insert(heroSlides).values(v).returning())[0];
export const updateHeroSlide = async (id: string, v: Partial<typeof heroSlides.$inferInsert>, tx: Tx = db) =>
  (await tx.update(heroSlides).set(v).where(eq(heroSlides.id, id)).returning())[0];
export const deleteHeroSlide = (id: string, tx: Tx = db) => tx.delete(heroSlides).where(eq(heroSlides.id, id));
/* one update per id; run it in a transaction */
export async function setHeroSlidePositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(heroSlides).set({ position }).where(eq(heroSlides.id, id));
}

/* ---------- promo deals ---------- */

export const listPromoDeals = ({ activeOnly = false } = {}, tx: Tx = db) =>
  tx.query.promoDeals.findMany({
    where: activeOnly ? eq(promoDeals.active, true) : undefined,
    orderBy: asc(promoDeals.position),
  });
export const findPromoDeal = (id: string, tx: Tx = db) => tx.query.promoDeals.findFirst({ where: eq(promoDeals.id, id) });
export const insertPromoDeal = async (v: typeof promoDeals.$inferInsert, tx: Tx = db) =>
  (await tx.insert(promoDeals).values(v).returning())[0];
export const updatePromoDeal = async (id: string, v: Partial<typeof promoDeals.$inferInsert>, tx: Tx = db) =>
  (await tx.update(promoDeals).set(v).where(eq(promoDeals.id, id)).returning())[0];
export const deletePromoDeal = (id: string, tx: Tx = db) => tx.delete(promoDeals).where(eq(promoDeals.id, id));
/* one update per id; run it in a transaction */
export async function setPromoDealPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(promoDeals).set({ position }).where(eq(promoDeals.id, id));
}

/* ---------- training ---------- */

export const listTrainingCourses = ({ openOnly = false } = {}, tx: Tx = db) =>
  tx.query.trainingCourses.findMany({
    where: openOnly ? eq(trainingCourses.open, true) : undefined,
    orderBy: asc(trainingCourses.position),
  });
export const findTrainingCourse = (id: string, tx: Tx = db) =>
  tx.query.trainingCourses.findFirst({ where: eq(trainingCourses.id, id) });
export const insertTrainingCourse = async (v: typeof trainingCourses.$inferInsert, tx: Tx = db) =>
  (await tx.insert(trainingCourses).values(v).returning())[0];
export const updateTrainingCourse = async (id: string, v: Partial<typeof trainingCourses.$inferInsert>, tx: Tx = db) =>
  (await tx.update(trainingCourses).set(v).where(eq(trainingCourses.id, id)).returning())[0];
export const deleteTrainingCourse = (id: string, tx: Tx = db) => tx.delete(trainingCourses).where(eq(trainingCourses.id, id));

export const insertTrainingApplication = async (v: typeof trainingApplications.$inferInsert, tx: Tx = db) =>
  (await tx.insert(trainingApplications).values(v).returning())[0];
export const listTrainingApplications = ({ courseId }: { courseId?: string } = {}, tx: Tx = db) =>
  tx.query.trainingApplications.findMany({
    where: courseId ? eq(trainingApplications.courseId, courseId) : undefined,
    orderBy: desc(trainingApplications.createdAt),
  });
export const updateTrainingApplication = (id: string, v: Partial<typeof trainingApplications.$inferInsert>, tx: Tx = db) =>
  tx.update(trainingApplications).set(v).where(eq(trainingApplications.id, id));

/* ---------- contact messages ---------- */

export const insertContactMessage = async (v: typeof contactMessages.$inferInsert, tx: Tx = db) =>
  (await tx.insert(contactMessages).values(v).returning())[0];
export const listContactMessages = (tx: Tx = db) =>
  tx.query.contactMessages.findMany({ orderBy: desc(contactMessages.createdAt) });
export const updateContactMessage = (id: string, v: Partial<typeof contactMessages.$inferInsert>, tx: Tx = db) =>
  tx.update(contactMessages).set(v).where(eq(contactMessages.id, id));
