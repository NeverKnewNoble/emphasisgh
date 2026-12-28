import { after, NextResponse } from "next/server";
import { body, handle } from "../../_lib/http";
import { forgotInput, forgotLimit } from "../../_lib/auth";
import { auth } from "../../_lib/betterAuth";
import { findUserByLogin } from "@/db/queries/users";

/*
  POST /api/auth/forgot-password: always 202. The lookup, Better Auth's token and the email all
  happen after the response, so neither the answer nor its timing says whether the account exists.
*/
export const POST = handle(
  "public",
  async (req) => {
    const { email } = await body(req, forgotInput);
    forgotLimit(req, email);
    const requestHeaders = new Headers(req.headers);
    after(async () => {
      try {
        const user = await findUserByLogin(email);
        if (!user || user.disabledAt || user.email !== email) return;
        await auth.api.requestPasswordReset({ body: { email }, headers: requestHeaders });
      } catch (err) {
        console.error("[forgot-password]", err);
      }
    });
    return NextResponse.json({ data: { ok: true } }, { status: 202 });
  },
  { skipViewer: true },
);
