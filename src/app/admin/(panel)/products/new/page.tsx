import type { Metadata } from "next";
import { Suspense } from "react";
import ProductEditor from "@/components/admin/ProductEditor";
import ProductEditorSkeleton from "@/components/skeleton/admin/ProductEditorSkeleton";

export const metadata: Metadata = { title: "Add a product" };

/* Static shell: the category and variation lists load in the browser */
export default function AdminNewProductPage() {
  return (
    <Suspense fallback={<ProductEditorSkeleton label="Loading the product form" />}>
      <ProductEditor />
    </Suspense>
  );
}
