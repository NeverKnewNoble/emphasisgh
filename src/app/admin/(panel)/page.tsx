import type { Metadata } from "next";
import DashboardView from "@/components/admin/DashboardView";
import { adminCategories, adminOrders, adminProducts } from "@/utils/admin";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboardPage() {
  const products = adminProducts();
  return (
    <DashboardView
      orders={adminOrders()}
      productCount={products.length}
      draftCount={products.filter((p) => p.status === "draft").length}
      categoryCount={adminCategories().length}
    />
  );
}
