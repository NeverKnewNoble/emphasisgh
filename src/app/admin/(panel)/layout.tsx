import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminShell from "@/components/admin/AdminShell";
import AdminLoading from "@/components/skeleton/admin/AdminLoading";
import { getViewer } from "@/app/api/_lib/session";
import type { AdminPanelLayoutProps } from "@/types/admin";
import { ADMIN_NAV } from "@/utils/sampleData";

/* Every admin page except sign-in: sidebar, staff check and content area */
export default function AdminPanelLayout({ children }: AdminPanelLayoutProps) {
  return (
    <AdminShell links={ADMIN_NAV}>
      <Suspense fallback={<AdminLoading label="Checking your access" />}>
        <StaffOnly>{children}</StaffOnly>
      </Suspense>
    </AdminShell>
  );
}

/* The server-side check: Better Auth's session must belong to staff or an owner.
   It reads the cookie, so it streams in behind the Suspense boundary. */
async function StaffOnly({ children }: AdminPanelLayoutProps) {
  const viewer = await getViewer();
  if (!viewer || viewer.role === "customer") redirect("/admin/login");
  return children;
}
