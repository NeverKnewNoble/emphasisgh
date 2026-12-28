import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "./columns";
import { userRole } from "./enums";

/* Customers (types/account.ts Session) and staff (types/admin.ts AdminSession).
   Better Auth reads and writes this table; passwords live in accounts. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /* stored lower-case */
  email: text("email").notNull().unique(),
  /* stored as +233XXXXXXXXX so "024 123 4567" and "+233241234567" match */
  phone: text("phone").unique(),
  role: userRole("role").default("customer").notNull(),
  business: text("business"),
  /* delivery area and landmark, e.g. "East Legon, near the A&C Mall" */
  address: text("address"),
  smsUpdates: boolean("sms_updates").default(true).notNull(),
  /* Better Auth: true once the email is confirmed (Google sign-ins arrive verified) */
  emailVerified: boolean("email_verified").default(false).notNull(),
  /* Better Auth: profile picture from Google, if any */
  image: text("image"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  /* staff can be switched off without deleting their order history */
  disabledAt: timestamp("disabled_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* Better Auth sign-in sessions. The cookie carries the token, signed with BETTER_AUTH_SECRET. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ip: text("ip"),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

/* Better Auth: one row per way of signing in. providerId "credential" holds the password hash
   (Argon2id); "google" holds the Google account id and tokens. */
export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("accounts_user_idx").on(t.userId), uniqueIndex("accounts_provider_account_idx").on(t.providerId, t.accountId)],
);

/* Better Auth: short-lived tokens such as password-reset and staff-invite links */
export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);
