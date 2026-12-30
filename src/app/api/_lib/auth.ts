import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { emailButton, emailLayout, esc } from "@/utils/api/email";
import { normalisePhone } from "@/utils/api/phone";
import { clientIp, rateLimit } from "./http";
import { appUrl } from "./email";

/*
  Input checks, rate limits and emails shared by the auth, account/profile, admin/auth and
  admin/staff routes. Passwords, sessions and tokens are Better Auth's (./betterAuth.ts).
*/

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/* ---------- zod schemas ---------- */

const name = z.string().trim().min(2, "Enter your name").max(120, "Keep the name under 120 characters");
const email = z
  .string({ error: "Enter your email address" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254));
const phone = z
  .string({ error: "Enter a phone number" })
  .trim()
  .transform((v, ctx) => {
    const p = normalisePhone(v);
    if (!p) {
      ctx.addIssue({ code: "custom", message: "Enter a Ghana mobile number, e.g. 024 123 4567" });
      return z.NEVER;
    }
    return p;
  });
/* "" or null clears it */
const optionalPhone = z.union([z.null(), z.literal("").transform(() => null), phone]);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => v || null);
const newPassword = z
  .string({ error: "Enter a password" })
  .min(8, "Use at least 8 characters")
  .max(200, "Keep the password under 200 characters");
const anyPassword = z.string({ error: "Enter your password" }).min(1, "Enter your password").max(200);

export const signUpInput = z.object({
  name,
  email,
  phone,
  password: newPassword,
  terms: z.literal(true, "Please accept the terms of sale"),
});

export const signInInput = z.object({
  login: z.string({ error: "Enter your email or phone number" }).trim().min(1, "Enter your email or phone number").max(254),
  password: anyPassword,
  remember: z.boolean().optional(),
});

export const staffSignInInput = z.object({ email, password: anyPassword });

export const forgotInput = z.object({ email });

export const resetInput = z.object({
  token: z.string().min(10, "This link isn't valid").max(200),
  password: newPassword,
});

export const changePasswordInput = z.object({ current: anyPassword, next: newPassword });

export const profileInput = z
  .object({
    name,
    email,
    phone: optionalPhone,
    business: optionalText(120),
    address: optionalText(300),
    smsUpdates: z.boolean(),
    /* profile photo: the url of an avatar_image upload from this account, or null to remove it */
    image: z.url({ protocol: /^https$/, error: "Upload the photo again" }).max(2048).nullable(),
  })
  .partial();

/* password is left out by accounts that only sign in with Google */
export const deleteAccountInput = z.object({ password: anyPassword.optional() });

export const staffInviteInput = z.object({
  name: z.string().trim().min(2, "Enter their name").max(120),
  email,
  role: z.enum(["staff", "owner"]),
});

export const staffUpdateInput = z
  .object({
    name: z.string().trim().min(2, "Enter their name").max(120),
    role: z.enum(["staff", "owner"]),
    disabled: z.boolean(),
  })
  .partial();

/* ---------- sign-in ---------- */

export const signInLimit = (req: NextRequest, login: string) => {
  rateLimit(`signin:ip:${clientIp(req)}`, 10, 15 * MINUTE);
  rateLimit(`signin:login:${login}`, 10, 15 * MINUTE);
};
export const signUpLimit = (req: NextRequest, email: string) => {
  rateLimit(`signup:ip:${clientIp(req)}`, 5, HOUR);
  rateLimit(`signup:email:${email}`, 5, HOUR);
};
export const forgotLimit = (req: NextRequest, email: string) => {
  rateLimit(`forgot:ip:${clientIp(req)}`, 3, HOUR);
  rateLimit(`forgot:email:${email}`, 3, HOUR);
};

/* ---------- reset and invite emails ---------- */

export const resetEmail = (to: string, personName: string, link: string) => ({
  to,
  subject: "Reset your EMFARSIS password",
  html: emailLayout(
    "Reset your password",
    `<p>Hi ${esc(personName)},</p><p>Someone asked to reset the password for your EMFARSIS account. The link works for one hour.</p>` +
      emailButton(link, "Choose a new password") +
      `<p>If it wasn't you, ignore this email. Your password stays the same.</p>`,
  ),
});

export const inviteEmail = (to: string, personName: string, invitedBy: string, role: "staff" | "owner", link: string) => ({
  to,
  subject: "You've been added to the EMFARSIS admin",
  html: emailLayout(
    "Welcome to the EMFARSIS admin",
    `<p>Hi ${esc(personName)},</p><p>${esc(invitedBy)} added you as ${role === "owner" ? "an owner" : "staff"}. ` +
      `Set a password to sign in. The link works for 3 days.</p>` +
      emailButton(link, "Set your password") +
      `<p>Then sign in at ${esc(appUrl("/admin/login"))}.</p>`,
  ),
});

export const INVITE_TTL_MS = 72 * HOUR;
