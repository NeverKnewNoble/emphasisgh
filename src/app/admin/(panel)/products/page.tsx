import type { Metadata } from "next";
import ProductsView from "@/components/admin/ProductsView";

export const metadata: Metadata = { title: "Products" };

/* Static shell: products and the category filter load in the browser */
export default function AdminProductsPage() {
  return <ProductsView />;
}
