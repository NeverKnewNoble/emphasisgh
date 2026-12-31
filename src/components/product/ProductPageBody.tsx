import Link from "next/link";
import Carousel from "@/components/home/Carousel";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import ProductConfigurator from "@/components/product/ProductConfigurator";
import ProductArt from "@/components/products/ProductArt";
import Breadcrumb from "@/components/shop/Breadcrumb";
import type { Crumb, ProductPageBodyProps } from "@/types/shop";
import { getDeliveryOptions, getShopCategory } from "@/app/api/_lib/catalog";
import { relatedItems } from "@/utils/catalog";
import { formatCedi, pluralise } from "@/utils/format";
import { productHref, toFavourite } from "@/utils/product";

/* A product page: breadcrumb, order form, details and the related products row.
   Used at /shop/{category}/{product} and, for products in a type with 2+ products, /shop/{category}/{type}/{product}. */
export default async function ProductPageBody({ product }: ProductPageBodyProps) {
  const [{ delivery }, cat] = await Promise.all([getDeliveryOptions(), getShopCategory(product.categorySlug)]);
  const inType = !!product.typeSlug && (product.typeCount ?? 0) >= 2;
  // the menu item this product sits under is left out of "More …": its type when that lists 2+, else the product itself
  const related = relatedItems(cat, product.groupName, inType ? product.typeSlug! : product.slug);
  const crumbs: Crumb[] = [
    { label: "Home", href: "/" },
    { label: product.categoryName, href: `/shop/${product.categorySlug}` },
    ...(inType ? [{ label: product.typeName ?? product.typeSlug!, href: `/shop/${product.categorySlug}/${product.typeSlug}` }] : []),
  ];

  return (
    <div className="bg-white">
      <Breadcrumb crumbs={crumbs} current={product.name} />

      <div className="mx-auto max-w-360 px-5 pt-4 pb-20 lg:px-10">
        <ProductConfigurator product={product} delivery={delivery} href={productHref(product)} />
      </div>

      {/* Details */}
      <section id="details" aria-labelledby="details-title" className="scroll-mt-40 border-t border-line">
        <div className="mx-auto grid max-w-360 gap-14 px-5 py-20 lg:grid-cols-2 lg:gap-20 lg:px-10">
          <div>
            <h2 id="details-title" className="max-w-[24ch] font-display text-[clamp(1.27rem,2.21vw,1.78rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
              {product.storyTitle}
            </h2>
            <ul className="mt-6 flex flex-col gap-2.5 text-[16px]">
              {product.highlights.map((h) => (
                <li key={h} className="flex gap-3">
                  <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-orange" />
                  {h}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-col gap-7">
              {product.story.map((s) => (
                <div key={s.title}>
                  <h3 className="text-[17px] font-bold">{s.title}</h3>
                  <p className="mt-1.5 max-w-[62ch] text-[16px] leading-relaxed text-ink/80">{s.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-[clamp(1.27rem,2.21vw,1.78rem)] font-semibold tracking-[-0.02em]">Product details</h2>
            <dl className="mt-6 divide-y divide-line border-y border-line text-[15px]">
              {product.specs.map((s) => (
                <div key={s.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 py-3.5">
                  <dt className="font-semibold">{s.label}</dt>
                  <dd className="text-ink/80">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Related: the other menu items in the group; one with 2+ products opens its list */}
      {related.length > 0 && (
        <section aria-labelledby="related-title" className="pb-24">
          <div className="mx-auto max-w-360">
            <h2
              id="related-title"
              className="mb-8 px-5 font-display text-[clamp(1.61rem,2.98vw,2.38rem)] font-bold tracking-[-0.02em] lg:px-10"
            >
              More {product.groupName.toLowerCase()}
            </h2>
            <Carousel labelledBy="related-title" itemsLabel="products">
              {related.map((r) => {
                const many = (r.count ?? 0) >= 2;
                return (
                  <li key={r.slug} className="relative w-[60%] shrink-0 snap-start sm:w-[38%] md:w-[28%] lg:w-[calc((100%-3*1.25rem)/4)]">
                    <Link
                      href={`/shop/${product.categorySlug}/${r.slug}`}
                      className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
                    >
                      <div className="aspect-square overflow-hidden rounded-md border border-line bg-paper p-[10%] transition-colors group-hover:border-ink/30">
                        <ProductArt kind={r.art} color={r.color} />
                      </div>
                      <h3 className="mt-4 text-[16px] font-semibold group-hover:underline group-hover:underline-offset-4">{r.name}</h3>
                      <p className="mt-1 text-[15px] text-graphite">
                        {many ? `${pluralise(r.count ?? 0, "product")} · From ${formatCedi(r.fromPrice ?? r.price)}` : `From ${formatCedi(r.price)} each`}
                      </p>
                    </Link>
                    {cat && !many && <FavouriteButton className="absolute top-3 right-3" item={toFavourite(cat, r)} />}
                  </li>
                );
              })}
            </Carousel>
          </div>
        </section>
      )}
    </div>
  );
}
