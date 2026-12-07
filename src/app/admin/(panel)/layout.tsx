import AdminShell from "@/components/admin/AdminShell";
import { ADMIN_NAV } from "@/utils/sampleData";

/* Every admin page except sign-in: sidebar, staff check and content area */
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell links={ADMIN_NAV}>{children}</AdminShell>;
}
