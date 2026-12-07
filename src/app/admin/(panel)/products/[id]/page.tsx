import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductEditor from "@/components/admin/ProductEditor";
import type { AdminProductContentProps } from "@/types/admin";
import { adminProducts, categoryOptions, getAdminProduct, variationSets } from "@/utils/admin";

export function generateStaticParams() {
  return adminProducts().map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/admin/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getAdminProduct(id)?.name ?? "Product" };
}

export default function AdminProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div aria-busy="true" aria-label="Loading product" className="h-96 animate-pulse rounded-md bg-white motion-reduce:animate-none" />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: AdminProductContentProps) {
  const { id } = await params;
  const product = getAdminProduct(id);
  if (!product) notFound();
  return <ProductEditor product={product} categories={categoryOptions()} variations={variationSets()} />;
}
