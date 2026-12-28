import type { Metadata } from "next";
import DashboardView from "@/components/admin/DashboardView";

export const metadata: Metadata = { title: "Dashboard" };

/* Static shell: DashboardView reads GET /api/admin/dashboard in the browser */
export default function AdminDashboardPage() {
  return <DashboardView />;
}
