import "server-only";
import { headers } from "next/headers";
import type { Role, Viewer } from "@/types/api/session";
import { auth } from "./betterAuth";

export { endSession } from "./betterAuth";

/*
  The signed-in user for this request, or null. Better Auth checks the signed cookie, the
  session row and its expiry, and moves a 30-day session forward once a day.
  Switched-off accounts count as signed out.
*/
export async function getViewer(): Promise<Viewer | null> {
  const data = await auth.api.getSession({ headers: await headers() });
  if (!data) return null;
  const user = data.user as typeof data.user & { role?: string; phone?: string | null; disabledAt?: Date | null };
  if (user.disabledAt) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: (user.role ?? "customer") as Role,
    sessionId: data.session.id,
  };
}
