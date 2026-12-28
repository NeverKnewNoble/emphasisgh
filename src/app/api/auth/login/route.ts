import { body, handle } from "../../_lib/http";
import { signInInput, signInLimit } from "../../_lib/auth";
import { signInWithPassword } from "../../_lib/betterAuth";
import { loginKey, toPublicUser } from "@/utils/api/auth";

/* POST /api/auth/login: { login (email or phone), password, remember? }. Better Auth checks the password and sets the cookie. */
export const POST = handle("public", async (req) => {
  const input = await body(req, signInInput);
  const login = loginKey(input.login);
  signInLimit(req, login);
  /* 30 days when remembered (the default); otherwise the cookie ends with the browser */
  const user = await signInWithPassword(req, login, input.password, { remember: input.remember !== false });
  return { user: toPublicUser(user) };
});
