import { handle, noContent } from "../../_lib/http";
import { endSession } from "../../_lib/betterAuth";

/* POST /api/auth/logout: public so a stale or expired cookie still gets cleared */
export const POST = handle(
  "public",
  async () => {
    await endSession();
    return noContent();
  },
  { skipViewer: true },
);
