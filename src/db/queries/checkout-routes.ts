import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import type { SiteSettings, Tx } from "@/types/db";
import { cartItems, siteSettings } from "@/db/schema";

/* Extra reads for the cart, promo and checkout routes (src/app/api/cart, checkout). */

/* the signed-in cart, bare rows only: each line is re-priced from the catalogue */
export const listCartRows = (userId: string, tx: Tx = db) =>
  tx.query.cartItems.findMany({ where: eq(cartItems.userId, userId), orderBy: asc(cartItems.createdAt) });

export const findCartRow = (userId: string, id: string, tx: Tx = db) =>
  tx.query.cartItems.findFirst({ where: and(eq(cartItems.id, id), eq(cartItems.userId, userId)) });

export async function deleteCartRows(userId: string, ids: string[], tx: Tx = db) {
  if (ids.length) await tx.delete(cartItems).where(and(eq(cartItems.userId, userId), inArray(cartItems.id, ids)));
}

/* one site_settings value, typed by its key; undefined when it hasn't been saved */
export async function findSetting<K extends keyof SiteSettings>(key: K, tx: Tx = db) {
  const row = await tx.query.siteSettings.findFirst({ where: eq(siteSettings.key, key) });
  return row?.value as SiteSettings[K] | undefined;
}
