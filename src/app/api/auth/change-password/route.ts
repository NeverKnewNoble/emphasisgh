import { body, handle, noContent } from "../../_lib/http";
import { ApiError } from "../../_lib/errors";
import { changePasswordInput } from "../../_lib/auth";
import { auth, toApiError } from "../../_lib/betterAuth";

/* POST /api/auth/change-password: { current, next }; signs out every other session */
export const POST = handle("user", async (req) => {
  const { current, next } = await body(req, changePasswordInput);
  if (current === next)
    throw new ApiError("UNPROCESSABLE", "Choose a password you haven't used here.", { next: "Use a different password" });
  try {
    await auth.api.changePassword({
      body: { currentPassword: current, newPassword: next, revokeOtherSessions: true },
      headers: req.headers,
    });
  } catch (err) {
    toApiError(err, { message: "Your current password isn't right.", fields: { current: "That isn't your current password" } });
  }
  return noContent();
});
