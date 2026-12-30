import type { UserRow } from "@/types/db";
import type { AdminSession } from "@/types/admin";
import type { PublicUser, StaffAccount } from "@/types/api/auth";
import { localPhone, normalisePhone } from "./phone";

/* ---------- emails and logins ---------- */

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

/* The login field takes an email or a phone number */
export const loginKey = (login: string) => (login.includes("@") ? normaliseEmail(login) : (normalisePhone(login) ?? login.trim()));

/* ---------- row → response shapes ---------- */

export const toPublicUser = (u: UserRow): PublicUser => ({
  id: u.id,
  name: u.name,
  email: u.email,
  ...(u.phone && { phone: localPhone(u.phone) }),
  ...(u.business && { business: u.business }),
  ...(u.address && { address: u.address }),
  smsUpdates: u.smsUpdates,
  ...(u.image && { image: u.image }),
  role: u.role,
});

/* types/admin.ts AdminSession, plus id */
export const toAdminSession = (u: UserRow): AdminSession & { id: string } => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role === "owner" ? "Owner" : "Staff",
});

/* passwordSet: whether they have accepted the invite (see usersWithPassword) */
export const toStaffAccount = (u: UserRow, passwordSet: boolean): StaffAccount => ({
  id: u.id,
  name: u.name,
  email: u.email,
  ...(u.phone && { phone: localPhone(u.phone) }),
  role: u.role === "owner" ? "owner" : "staff",
  disabled: !!u.disabledAt,
  passwordSet,
  lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  createdAt: u.createdAt.toISOString(),
});
