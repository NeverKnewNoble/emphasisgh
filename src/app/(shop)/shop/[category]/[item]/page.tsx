import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import ProductPageBody from "@/components/product/ProductPageBody";
import ProductTypeView from "@/components/shop/ProductTypeView";
import ProductSkeleton from "@/components/skeleton/shop/ProductSkeleton";
import ProductTypeSkeleton from "@/components/skeleton/shop/ProductTypeSkeleton";
import type { ProductContentProps } from "@/types/product";
import { listShopItemParams, resolveShopItem } from "@/app/api/_lib/catalog";
import { productHref } from "@/utils/product";
import { atLeastOne } from "@/utils/staticParams";

/*
  /shop/{category}/{item} is a menu item (product type) or a product:
  a type with 2+ published products shows its list; otherwise the product's order form.
*/

/* Published products and types with 2+ products are prebuilt; ones added later render on request */
export async function generateStaticParams() {
  return atLeastOne(await listShopItemParams(), { category: "__placeholder__", item: "__placeholder__" });
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]/[item]">): Promise<Metadata> {
  const { category, item } = await params;
  const found = await resolveShopItem(category, item);
  if (!found) return {};
  return found.kind === "type"
    ? { title: `${found.type.name} | EMFARSIS`, description: found.type.intro }
    : { title: `${found.product.name} | EMFARSIS`, description: found.product.summary };
}

/* URL params are read inside <Suspense> so client navigations can show the placeholder instantly */
export default function ShopItemPage({ params }: PageProps<"/shop/[category]/[item]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ShopItemContent params={params} />
    </Suspense>
  );
}

async function ShopItemContent({ params }: ProductContentProps) {
  const { category, item } = await params;
  const found = await resolveShopItem(category, item);
  if (!found) notFound();

  if (found.kind === "type") {
    return (
      <Suspense fallback={<ProductTypeSkeleton />}>
        <ProductTypeView type={found.type} />
      </Suspense>
    );
  }
  // a product reached by its own slug that now sits in a 2+ type lives under the type's address
  if ((found.product.typeCount ?? 0) >= 2) redirect(productHref(found.product));
  return <ProductPageBody product={found.product} />;
}
