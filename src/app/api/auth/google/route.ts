import { z } from "zod";
import { body, handle } from "../../_lib/http";
import { ApiError } from "../../_lib/errors";
import { auth, googleEnabled } from "../../_lib/betterAuth";
import { safeNext } from "@/utils/session";

const googleInput = z.object({ next: z.string().max(500).optional() });

/*
  POST /api/auth/google: { next? } → { url }. The browser goes to that Google page; Google sends
  it back to /api/auth/callback/google (Better Auth), which signs in or creates the customer and
  then opens `next`. A failed or cancelled sign-in lands on /auth/login?error=google.
*/
export const POST = handle(
  "public",
  async (req) => {
    if (!googleEnabled) throw new ApiError("NOT_FOUND", "Google sign-in isn't set up yet.");
    const { next } = await body(req, googleInput);
    const res = await auth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: safeNext(next, "/account"),
        errorCallbackURL: "/auth/login?error=google",
      },
      headers: req.headers,
    });
    if (!res.url) throw new ApiError("INTERNAL", "Google sign-in couldn't start. Please try again.");
    return { url: res.url };
  },
  { skipViewer: true },
);
