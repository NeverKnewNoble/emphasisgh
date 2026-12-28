import { body, created, handle } from "../../_lib/http";
import { conflict } from "../../_lib/errors";
import { signUpInput, signUpLimit } from "../../_lib/auth";
import { signUpWithPassword } from "../../_lib/betterAuth";
import { toPublicUser } from "@/utils/api/auth";
import { findUserByLogin } from "@/db/queries/users";

/* POST /api/auth/sign-up: creates a customer through Better Auth and signs them in */
export const POST = handle("public", async (req) => {
  const input = await body(req, signUpInput);
  signUpLimit(req, input.email);

  const [byEmail, byPhone] = await Promise.all([findUserByLogin(input.email), findUserByLogin(input.phone)]);
  const fields: Record<string, string> = {};
  if (byEmail) fields.email = "An account already uses this email. Sign in instead.";
  if (byPhone) fields.phone = "An account already uses this phone number.";
  if (byEmail || byPhone) throw conflict("You may already have an account.", fields);

  const user = await signUpWithPassword(req, input);
  return created({ user: toPublicUser(user) });
});
