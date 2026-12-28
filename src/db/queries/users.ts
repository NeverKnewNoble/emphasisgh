import "server-only";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { users } from "@/db/schema";

export const findUserById = (id: string, tx: Tx = db) =>
  tx.query.users.findFirst({ where: eq(users.id, id) });

/* login accepts "Email or phone number" */
export const findUserByLogin = (emailOrPhone: string, tx: Tx = db) =>
  tx.query.users.findFirst({ where: or(eq(users.email, emailOrPhone), eq(users.phone, emailOrPhone)) });

export const insertUser = async (values: typeof users.$inferInsert, tx: Tx = db) =>
  (await tx.insert(users).values(values).returning())[0];

export const updateUser = async (id: string, values: Partial<typeof users.$inferInsert>, tx: Tx = db) =>
  (await tx.update(users).set(values).where(eq(users.id, id)).returning())[0];

export const listStaff = (tx: Tx = db) =>
  tx.query.users.findMany({ where: or(eq(users.role, "staff"), eq(users.role, "owner")), orderBy: users.name });

/* Sessions, accounts and reset tokens belong to Better Auth (src/app/api/_lib/betterAuth.ts). */
