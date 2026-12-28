import type { Metadata } from "next";
import CategoriesView from "@/components/admin/CategoriesView";

export const metadata: Metadata = { title: "Categories" };

/* Static shell: the categories load in the browser */
export default function AdminCategoriesPage() {
  return <CategoriesView />;
}
