import "server-only";
import { and, count, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { accounts, users } from "@/db/schema";

/* Extra queries for the auth, profile and staff routes (src/app/api/auth, account/profile, admin/staff). */

/* sessions, accounts, cart, favourites and designs cascade; orders keep the row with user_id = null */
export const deleteUser = (id: string, tx: Tx = db) => tx.delete(users).where(eq(users.id, id));

/* owners who can still sign in */
export const countActiveOwners = async (tx: Tx = db) =>
  (await tx.select({ n: count() }).from(users).where(and(eq(users.role, "owner"), isNull(users.disabledAt))))[0]?.n ?? 0;

/* which of these users have set a password (Better Auth's credential account) */
export async function usersWithPassword(userIds: string[], tx: Tx = db) {
  if (!userIds.length) return new Set<string>();
  const rows = await tx
    .select({ userId: accounts.userId })
    .from(accounts)
    .where(and(inArray(accounts.userId, userIds), eq(accounts.providerId, "credential"), isNotNull(accounts.password)));
  return new Set(rows.map((r) => r.userId));
}
