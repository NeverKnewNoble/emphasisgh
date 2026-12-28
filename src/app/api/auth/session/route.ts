import { handle } from "../../_lib/http";
import { toPublicUser } from "@/utils/api/auth";
import { findUserById } from "@/db/queries/users";

/* GET /api/auth/session: { user: Session & { id, role } | null } */
export const GET = handle("public", async (_req, _ctx, viewer) => {
  const user = viewer ? await findUserById(viewer.id) : undefined;
  return { user: user ? toPublicUser(user) : null };
});
