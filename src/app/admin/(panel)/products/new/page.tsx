import type { Metadata } from "next";
import ProductEditor from "@/components/admin/ProductEditor";
import { categoryOptions, variationSets } from "@/utils/admin";

export const metadata: Metadata = { title: "Add a product" };

export default function AdminNewProductPage() {
  return <ProductEditor categories={categoryOptions()} variations={variationSets()} />;
}
