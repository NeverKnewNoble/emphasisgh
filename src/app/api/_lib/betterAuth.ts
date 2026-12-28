import "server-only";
import { hash, verify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { cookies, headers } from "next/headers";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { findUserById, findUserByLogin, updateUser } from "@/db/queries/users";
import { ApiError } from "./errors";
import { appUrl, sendEmail } from "./email";
import { resetEmail } from "./auth";

/*
  Better Auth does all of the security work: password hashing and checks, sessions and their
  cookies, reset and invite tokens, Google sign-in and its CSRF state. Our routes in
  src/app/api/auth/* only validate the form input, look a phone number up, and turn
  Better Auth's errors into our { error: { code, message, fields } } shape.

  The HTTP endpoints our routes wrap are switched off (disabledPaths), so nobody can skip that
  validation by calling /api/auth/sign-up/email directly. Server calls through auth.api still work.
  What stays open over HTTP: Google's callback (/api/auth/callback/google) and get-session.
*/

const DAY = 24 * 60 * 60;
const MESSAGES = {
  disabled: "This account has been switched off. Please contact the studio.",
  wrongLogin: "That email, phone number or password isn't right.",
  staffOnly: "This sign-in is for EMFARSIS staff. Customers can sign in on the shop.",
};

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          prompt: "select_account" as const,
        },
      }
    : {};

export { googleEnabled } from "./google";

export const auth = betterAuth({
  appName: "EMFARSIS",
  /* left unset in development, Better Auth uses the address the request came in on */
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.APP_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: process.env.NODE_ENV === "development" ? ["http://localhost:*"] : [],
  telemetry: { enabled: false },
  /* transaction: a sign-up writes users and accounts together, or neither */
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),

  user: {
    modelName: "users",
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "customer", input: false },
      phone: { type: "string", required: false, input: false },
      disabledAt: { type: "date", required: false, input: false },
    },
  },
  session: {
    modelName: "sessions",
    fields: { ipAddress: "ip" },
    /* 30 days, moved forward once a day while in use. "Keep me signed in" off → ends with the browser. */
    expiresIn: 30 * DAY,
    updateAge: DAY,
  },
  account: {
    modelName: "accounts",
    /* Google confirms the email, so a Google sign-in joins an existing account with that email */
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  verification: { modelName: "verifications" },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 200,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    /* Argon2id, so the hashes moved over from the old users.password_hash keep working */
    password: {
      hash: (password) => hash(password),
      verify: ({ hash: stored, password }) => verify(stored, password).catch(() => false),
    },
    /* Only /api/auth/forgot-password asks for this, and it runs after the response has gone */
    sendResetPassword: async ({ user, token }) => {
      await sendEmail(resetEmail(user.email, user.name, resetLink(token)));
    },
  },
  socialProviders: google,

  disabledPaths: [
    "/sign-in/social",
    "/sign-up/email",
    "/sign-in/email",
    "/request-password-reset",
    "/reset-password",
    "/change-password",
    "/set-password",
    "/verify-password",
    "/update-user",
    "/change-email",
    "/delete-user",
  ],

  databaseHooks: {
    session: {
      create: {
        /* switched-off staff can't start a session, by password or by Google */
        before: async (session) => {
          const user = await findUserById(session.userId);
          if (user?.disabledAt) throw new APIError("FORBIDDEN", { message: MESSAGES.disabled });
        },
        after: async (session) => {
          await updateUser(session.userId, { lastLoginAt: new Date() });
        },
      },
    },
  },

  advanced: {
    cookiePrefix: "emf",
    /* uuids made here ("uuid" would leave it to the database, and only users.id has a default);
       users.id and every foreign key to it are uuid columns */
    database: { generateId: () => crypto.randomUUID() },
  },

  /* sets Better Auth's cookies from route handlers and server actions; must stay last */
  plugins: [nextCookies()],
});

/* The page the emailed link opens; it posts the token back to /api/auth/reset-password */
export const resetLink = (token: string) => appUrl(`/auth/reset-password?token=${encodeURIComponent(token)}`);

/* ---------- Better Auth errors → our ApiError ---------- */

export function toApiError(err: unknown, fallback: { message: string; fields?: Record<string, string> }): never {
  if (err instanceof ApiError) throw err;
  if (isAPIError(err)) {
    if (err.status === "FORBIDDEN") throw new ApiError("FORBIDDEN", err.body?.message ?? MESSAGES.disabled);
    if (err.status === "TOO_MANY_REQUESTS") throw new ApiError("RATE_LIMITED", "Too many tries. Please wait a few minutes.");
    const status = err.status === "UNAUTHORIZED" ? "UNAUTHENTICATED" : "UNPROCESSABLE";
    throw new ApiError(status, fallback.message, fallback.fields);
  }
  throw err;
}

/* ---------- helpers for our routes ---------- */

/* Signs out the current browser: deletes the session row and clears the cookie. Never throws. */
export async function endSession() {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    /* no session or already expired: just clear the cookies below */
  }
  const ctx = await auth.$context;
  const jar = await cookies();
  jar.delete(ctx.authCookies.sessionToken.name);
  jar.delete(ctx.authCookies.dontRememberToken.name);
}

/* Ends the session that sign-in just started (staff sign-in refusing a customer account) */
export async function undoSignIn(token: string) {
  const ctx = await auth.$context;
  await ctx.internalAdapter.deleteSession(token);
  const jar = await cookies();
  jar.delete(ctx.authCookies.sessionToken.name);
  jar.delete(ctx.authCookies.dontRememberToken.name);
}

/* true when the account can sign in with a password (Google-only accounts and unaccepted invites can't) */
export async function hasPassword(userId: string) {
  const ctx = await auth.$context;
  return !!(await ctx.internalAdapter.findCredentialAccount(userId))?.password;
}

/* Signs out every session of the user (staff switched off) */
export async function endUserSessions(userId: string) {
  const ctx = await auth.$context;
  await ctx.internalAdapter.deleteUserSessions(userId);
}

/*
  A set-password link for an invited staff member. It is a Better Auth reset token, so
  /api/auth/reset-password accepts it and creates the account's password on first use.
*/
export async function issueInviteLink(userId: string, ttlMs: number) {
  const ctx = await auth.$context;
  const token = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  await ctx.internalAdapter.createVerificationValue({
    identifier: `reset-password:${token}`,
    value: userId,
    expiresAt: new Date(Date.now() + ttlMs),
  });
  return resetLink(token);
}

/*
  Email-or-phone sign-in. A phone number is looked up to find the account's email; Better Auth
  then checks the password (and burns the same time on a dummy hash when there's no account)
  and sets the session cookie. Same error for "no account" and "wrong password".
*/
export async function signInWithPassword(
  req: NextRequest,
  login: string,
  password: string,
  opts: { staffOnly?: boolean; remember?: boolean } = {},
) {
  const email = login.includes("@") ? login : ((await findUserByLogin(login))?.email ?? `${crypto.randomUUID()}@unknown.invalid`);
  let signedIn;
  try {
    signedIn = await auth.api.signInEmail({
      body: { email, password, rememberMe: opts.remember !== false },
      headers: req.headers,
    });
  } catch (err) {
    toApiError(err, { message: MESSAGES.wrongLogin });
  }
  const user = await findUserById(signedIn.user.id);
  if (!user) throw new ApiError("UNAUTHENTICATED", MESSAGES.wrongLogin);
  if (opts.staffOnly && user.role === "customer") {
    await undoSignIn(signedIn.token);
    throw new ApiError("FORBIDDEN", MESSAGES.staffOnly);
  }
  return user;
}

/* Creates a customer with a password and signs them in (the route has already checked the input) */
export async function signUpWithPassword(
  req: NextRequest,
  input: { name: string; email: string; phone: string; password: string },
) {
  let created;
  try {
    created = await auth.api.signUpEmail({
      body: { name: input.name, email: input.email, password: input.password, rememberMe: true },
      headers: req.headers,
    });
  } catch (err) {
    toApiError(err, {
      message: "You may already have an account.",
      fields: { email: "An account already uses this email. Sign in instead." },
    });
  }
  return (await updateUser(created.user.id, { phone: input.phone }))!;
}
