import type { Metadata } from "next";
import { Suspense } from "react";
import ProductEditor from "@/components/admin/ProductEditor";
import ProductEditorSkeleton from "@/components/skeleton/admin/ProductEditorSkeleton";
import type { AdminProductContentProps } from "@/types/admin";

export async function generateMetadata({ params }: PageProps<"/admin/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Product ${id}` };
}

/* Renders on request; the product loads in the browser (id = product code) */
export default function AdminProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<ProductEditorSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: AdminProductContentProps) {
  const { id } = await params;
  return <ProductEditor key={id} code={id} />;
}
