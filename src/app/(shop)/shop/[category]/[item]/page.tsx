import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Carousel from "@/components/home/Carousel";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import ProductConfigurator from "@/components/product/ProductConfigurator";
import ProductArt from "@/components/products/ProductArt";
import type { ProductContentProps } from "@/types/product";
import { formatCedi } from "@/utils/format";
import { getCategory } from "@/utils/catalog";
import { allProductParams, getProduct, relatedItems, toFavourite } from "@/utils/product";
import { DELIVERY_OPTIONS } from "@/utils/sampleData";

export function generateStaticParams() {
  return allProductParams();
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]/[item]">): Promise<Metadata> {
  const { category, item } = await params;
  const product = getProduct(category, item);
  return product ? { title: `${product.name} | EMFARSIS`, description: product.summary } : {};
}

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

/* URL params are read inside <Suspense> so client navigations can show the placeholder instantly */
export default function ProductPage({ params }: PageProps<"/shop/[category]/[item]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product" className="mx-auto grid max-w-360 gap-10 px-5 pt-16 pb-24 lg:grid-cols-2 lg:px-10">
      <div className="aspect-square animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
      <div>
        <div className="h-10 w-3/4 rounded-md bg-paper" />
        <div className="mt-6 h-4 w-full rounded bg-paper" />
        <div className="mt-3 h-4 w-5/6 rounded bg-paper" />
        <div className="mt-10 h-24 rounded-md bg-paper" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: ProductContentProps) {
  const { category, item } = await params;
  const product = getProduct(category, item);
  if (!product) notFound();
  const related = relatedItems(product);
  const cat = getCategory(product.categorySlug);

  return (
    <div className="bg-white">
      <nav aria-label="Breadcrumb" className="mx-auto max-w-360 px-5 py-3.5 lg:px-10">
        <ol className="flex flex-wrap items-center gap-2 text-[14px]">
          {[
            { label: "Home", href: "/" },
            { label: product.categoryName, href: `/shop/${product.categorySlug}` },
          ].map((crumb) => (
            <li key={crumb.href} className="flex items-center gap-2">
              <Link href={crumb.href} className={`rounded-sm text-graphite hover:text-ink ${focus}`}>
                {crumb.label}
              </Link>
              <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-graphite">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </li>
          ))}
          <li aria-current="page" className="font-medium">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="mx-auto max-w-360 px-5 pt-4 pb-20 lg:px-10">
        <ProductConfigurator product={product} delivery={DELIVERY_OPTIONS} />
      </div>

      {/* Details */}
      <section id="details" aria-labelledby="details-title" className="scroll-mt-40 border-t border-line">
        <div className="mx-auto grid max-w-360 gap-14 px-5 py-20 lg:grid-cols-2 lg:gap-20 lg:px-10">
          <div>
            <h2 id="details-title" className="max-w-[24ch] font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-[1.15] tracking-[-0.03em]">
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
            <h2 className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold tracking-[-0.03em]">Product details</h2>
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

      {/* Related */}
      {related.length > 0 && (
        <section aria-labelledby="related-title" className="pb-24">
          <div className="mx-auto max-w-360">
            <h2
              id="related-title"
              className="mb-8 px-5 font-display text-[clamp(1.6rem,3vw,2.4rem)] font-semibold tracking-[-0.03em] lg:px-10"
            >
              More {product.groupName.toLowerCase()}
            </h2>
            <Carousel labelledBy="related-title" itemsLabel="products">
              {related.map((r) => {
                return (
                  <li key={r.slug} className="relative w-[60%] shrink-0 snap-start sm:w-[38%] md:w-[28%] lg:w-[calc((100%-5*1.25rem)/5.4)]">
                    <Link
                      href={`/shop/${product.categorySlug}/${r.slug}`}
                      className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
                    >
                      <div className="aspect-square overflow-hidden rounded-md border border-line bg-paper p-[10%] transition-colors group-hover:border-ink/30">
                        <ProductArt kind={r.art} color={r.color} />
                      </div>
                      <h3 className="mt-4 text-[16px] font-semibold group-hover:underline group-hover:underline-offset-4">{r.name}</h3>
                      <p className="mt-1 text-[15px] text-graphite">From {formatCedi(r.price)} each</p>
                    </Link>
                    {cat && <FavouriteButton className="absolute top-3 right-3" item={toFavourite(cat, r)} />}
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
