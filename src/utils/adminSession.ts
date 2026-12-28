import type { AdminSession } from "@/types/admin";
import type { PublicUser } from "@/types/services";

/* The signed-in user as the admin screens show them: staff and owners only, null for customers
   and signed-out visitors. The server checks the role again on every admin route. */
export function toAdminSession(user: PublicUser | null | undefined): AdminSession | null {
  if (!user || (user.role !== "staff" && user.role !== "owner")) return null;
  return { name: user.name, email: user.email, role: user.role === "owner" ? "Owner" : "Staff" };
}
