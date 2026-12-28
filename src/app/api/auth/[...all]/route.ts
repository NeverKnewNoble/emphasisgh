import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "../../_lib/betterAuth";

/*
  Better Auth's own endpoints that stay open over HTTP: Google's callback
  (/api/auth/callback/google) and /api/auth/get-session (see disabledPaths in _lib/betterAuth.ts).
  The folders next to this one (login, sign-up, google, …) are our routes and win for their paths.
*/
export const { GET, POST } = toNextJsHandler(auth);
