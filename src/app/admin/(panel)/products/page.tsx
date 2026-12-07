import type { Metadata } from "next";
import ProductsView from "@/components/admin/ProductsView";
import { adminProducts, categoryOptions } from "@/utils/admin";

export const metadata: Metadata = { title: "Products" };

export default function AdminProductsPage() {
  return <ProductsView products={adminProducts()} categories={categoryOptions()} />;
}
