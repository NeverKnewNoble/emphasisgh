import { body, handle, noContent } from "../../_lib/http";
import { resetInput } from "../../_lib/auth";
import { auth, toApiError } from "../../_lib/betterAuth";

/*
  POST /api/auth/reset-password: { token, password }. Also used by staff invites to set the first
  password. Better Auth uses the token once and signs the account out everywhere.
*/
export const POST = handle(
  "public",
  async (req) => {
    const { token, password } = await body(req, resetInput);
    try {
      await auth.api.resetPassword({ body: { token, newPassword: password }, headers: req.headers });
    } catch (err) {
      toApiError(err, {
        message: "This link has expired or was already used. Ask for a new one.",
        fields: { token: "Expired or already used" },
      });
    }
    return noContent();
  },
  { skipViewer: true },
);
