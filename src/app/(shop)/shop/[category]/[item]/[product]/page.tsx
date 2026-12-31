import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import ProductPageBody from "@/components/product/ProductPageBody";
import ProductSkeleton from "@/components/skeleton/shop/ProductSkeleton";
import type { TypeProductContentProps } from "@/types/shop";
import { getProductInType, listTypedProductParams } from "@/app/api/_lib/catalog";
import { productHref } from "@/utils/product";
import { atLeastOne } from "@/utils/staticParams";

/*
  /shop/{category}/{type}/{product}: a product inside a menu item (type) that holds 2+ published products.
  While the type holds one product, the product lives at /shop/{category}/{product} and this address redirects there.
*/

/* Products in types with 2+ products are prebuilt; ones added later render on request */
export async function generateStaticParams() {
  return atLeastOne(await listTypedProductParams(), {
    category: "__placeholder__",
    item: "__placeholder__",
    product: "__placeholder__",
  });
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]/[item]/[product]">): Promise<Metadata> {
  const { category, item, product } = await params;
  const found = await getProductInType(category, item, product);
  return found ? { title: `${found.name} | EMFARSIS`, description: found.summary } : {};
}

/* URL params are read inside <Suspense> so client navigations can show the placeholder instantly */
export default function TypeProductPage({ params }: PageProps<"/shop/[category]/[item]/[product]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <TypeProductContent params={params} />
    </Suspense>
  );
}

async function TypeProductContent({ params }: TypeProductContentProps) {
  const { category, item, product } = await params;
  const found = await getProductInType(category, item, product);
  if (!found) notFound();
  // once its type is back to one product, the product's address is /shop/{category}/{product} again
  const href = productHref(found);
  if (href !== `/shop/${category}/${item}/${product}`) redirect(href);
  return <ProductPageBody product={found} />;
}
