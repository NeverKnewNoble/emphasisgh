import { after } from "next/server";
import { findUserByLogin, insertUser, listStaff } from "@/db/queries/users";
import { usersWithPassword } from "@/db/queries/auth-routes";
import { created, body, handle } from "../../_lib/http";
import { conflict } from "../../_lib/errors";
import { sendEmail } from "../../_lib/email";
import { INVITE_TTL_MS, inviteEmail, staffInviteInput } from "../../_lib/auth";
import { issueInviteLink } from "../../_lib/betterAuth";
import { toStaffAccount } from "@/utils/api/auth";

/* GET /api/admin/staff (owner): staff and owner accounts */
export const GET = handle("owner", async () => {
  const staff = await listStaff();
  const withPassword = await usersWithPassword(staff.map((u) => u.id));
  return staff.map((u) => toStaffAccount(u, withPassword.has(u.id)));
});

/*
  POST /api/admin/staff (owner): { name, email, role } → the account. It has no password until
  they open the emailed set-password link (a Better Auth reset token that lasts 3 days).
*/
export const POST = handle("owner", async (req, _ctx, viewer) => {
  const input = await body(req, staffInviteInput);
  if (await findUserByLogin(input.email))
    throw conflict("An account already uses this email.", { email: "Already has an account" });

  const user = await insertUser({ name: input.name, email: input.email, role: input.role });
  const link = await issueInviteLink(user.id, INVITE_TTL_MS);
  after(() => sendEmail(inviteEmail(user.email, user.name, viewer.name, input.role, link)));
  return created(toStaffAccount(user, false));
});
