import { body, handle } from "../../../_lib/http";
import { signInLimit, staffSignInInput } from "../../../_lib/auth";
import { signInWithPassword } from "../../../_lib/betterAuth";
import { toAdminSession } from "@/utils/api/auth";

/* POST /api/admin/auth/login: { email, password } → { user: AdminSession }; 403 for customer accounts */
export const POST = handle(
  "public",
  async (req) => {
    const { email, password } = await body(req, staffSignInInput);
    signInLimit(req, email);
    const user = await signInWithPassword(req, email, password, { staffOnly: true });
    return { user: toAdminSession(user) };
  },
  { skipViewer: true },
);
