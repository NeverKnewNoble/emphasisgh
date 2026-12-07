import type { Metadata } from "next";
import CategoriesView from "@/components/admin/CategoriesView";
import { adminCategories } from "@/utils/admin";

export const metadata: Metadata = { title: "Categories" };

export default function AdminCategoriesPage() {
  return <CategoriesView categories={adminCategories()} />;
}
