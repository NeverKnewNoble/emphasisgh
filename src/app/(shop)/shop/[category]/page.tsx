import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Carousel from "@/components/home/Carousel";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import ProductPicture from "@/components/products/ProductPicture";
import CategorySkeleton from "@/components/skeleton/shop/CategorySkeleton";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import IconBadge from "@/components/ui/IconBadge";
import { PRODUCT_ICON_LABELS } from "@/components/ui/ProductIcon";
import type { CategoryContentProps, CategoryNavProps } from "@/types/catalog";
import { getShopCategory, listShopCategories } from "@/app/api/_lib/catalog";
import { toFavourite } from "@/utils/product";
import { wordsOn } from "@/utils/color";
import { HEADER_PHOTOS } from "@/utils/sampleData";
import { atLeastOne } from "@/utils/staticParams";

/* Visible categories are prebuilt; one shown later renders on request */
export async function generateStaticParams() {
  return atLeastOne((await listShopCategories()).map((c) => ({ category: c.slug })), { category: "__placeholder__" });
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  const cat = await getShopCategory(category);
  return cat ? { title: `${cat.title} | EMFARSIS`, description: cat.intro } : {};
}

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

/* Sidebar list: groups and their items, as on the reference page */
function GroupLinks({ cat }: CategoryNavProps) {
  return (
    <div className="divide-y divide-line">
      {cat.groups.map((g) => (
        <div key={g.slug} className="py-6 first:pt-0 last:pb-0">
          <h3 className="text-[17px] font-bold tracking-[-0.01em]">
            <a href={`#${g.slug}`} className={`rounded-sm hover:underline hover:underline-offset-4 ${focus}`}>
              {g.name}
            </a>
          </h3>
          <ul className="mt-3 flex flex-col">
            {g.items.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/shop/${cat.slug}/${item.slug}`}
                  className={`block rounded-sm py-1.5 text-[15px] text-ink/80 transition-colors hover:text-cyan-ink ${focus}`}
                >
                  {item.name}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={`#${g.slug}`}
                className={`block rounded-sm py-1.5 text-[15px] font-semibold text-cyan-ink hover:underline hover:underline-offset-4 ${focus}`}
              >
                {g.allLabel}
              </a>
            </li>
          </ul>
        </div>
      ))}
    </div>
  );
}

/* Reading params is pushed into a child behind <Suspense>, so client navigations
   between categories can show the placeholder instantly while the page streams in. */
export default function CategoryPage({ params }: PageProps<"/shop/[category]">) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}


async function CategoryContent({ params }: CategoryContentProps) {
  const { category } = await params;
  const cat = await getShopCategory(category);
  if (!cat) notFound();

  /* Banner: the admin's picture, else the standard photo. An uploaded picture is always shaded,
     in black unless a colour is picked; the words turn ink on a light colour. */
  const standard = HEADER_PHOTOS.categories[cat.slug];
  const fill = cat.bannerColor ?? (cat.bannerImage ? "#111111" : undefined);
  const photo = cat.bannerImage ? { src: cat.bannerImage, fill } : standard && { ...standard, fill };
  const inkWords = !!fill && !wordsOn(fill).light;
  const badges = [...new Set(cat.highlights.map((h) => h.art))].filter((kind) => PRODUCT_ICON_LABELS[kind]);

  return (
    <div className="overflow-x-clip bg-white">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mx-auto max-w-360 px-5 py-3.5 lg:px-10">
        <ol className="flex items-center gap-2 text-[14px]">
          <li>
            <Link href="/" className={`rounded-sm text-graphite hover:text-ink ${focus}`}>
              Home
            </Link>
          </li>
          <li aria-hidden className="text-graphite">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </li>
          <li aria-current="page" className="font-medium">
            {cat.name}
          </li>
        </ol>
      </nav>

      <div className="mx-auto grid max-w-360 grid-cols-1 px-5 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-x-12 lg:px-10 xl:grid-cols-[21rem_minmax(0,1fr)]">
        {/* Header band: an ink strip behind the first grid row, stretched past the
            viewport on both sides; the page wrapper's overflow-x-clip trims it */}
        <div aria-hidden className="col-span-full row-start-1 mx-[-100vw] bg-ink" style={fill ? { backgroundColor: fill } : undefined} />
        {/* The category photo over the strip: the grid row is centred on the page,
            so a screen-wide layer centred on it lines up with the viewport */}
        {photo && (
          <div aria-hidden className="relative col-span-full row-start-1">
            <div className="absolute inset-y-0 left-1/2 isolate w-screen -translate-x-1/2 overflow-hidden">
              <HeaderPhoto photo={photo} wordsEnd={63} />
            </div>
          </div>
        )}

        {/* Sidebar: always open on desktop, collapsible on small screens */}
        <aside className="relative z-10 row-start-2 mt-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-10 lg:mb-20 lg:self-start">
          <details className="group rounded-md border border-line bg-white lg:hidden">
            <summary className={`flex cursor-pointer list-none items-center justify-between px-5 py-4 text-[16px] font-semibold ${focus}`}>
              Browse {cat.name.toLowerCase()}
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="transition-transform group-open:rotate-180"
                aria-hidden
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <div className="border-t border-line px-5 py-6">
              <GroupLinks cat={cat} />
            </div>
          </details>

          <nav
            aria-label={`${cat.name} sections`}
            className="hidden rounded-md bg-white p-8 shadow-[0_24px_60px_-30px_rgba(17,17,17,0.35)] ring-1 ring-line lg:block"
          >
            <h2 className="border-b border-line pb-6 font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.02em]">
              {cat.name}
            </h2>
            <div className="pt-6">
              <GroupLinks cat={cat} />
            </div>
          </nav>
        </aside>

        {/* Header copy with the category's main products as icons; the photo shows on the right */}
        <header className={`relative col-start-1 row-start-1 py-12 lg:col-start-2 lg:py-16 ${inkWords ? "text-ink" : "text-white"}`}>
          <div className="max-w-xl">
            <h1 className="font-display text-[clamp(1.7rem,3.06vw,2.55rem)] font-semibold leading-[1.05] tracking-[-0.02em] text-balance">
              {cat.title}
            </h1>
            {cat.intro && <p className={`mt-5 text-[clamp(0.85rem,1.1vw,0.96rem)] leading-relaxed ${fill ? "" : "text-white/80"}`}>{cat.intro}</p>}
            {badges.length > 0 && (
              <ul aria-label={`Popular ${cat.name.toLowerCase()}`} className="mt-6 flex flex-wrap gap-2.5">
                {badges.map((kind) => (
                  <li key={kind}>
                    <IconBadge kind={kind} label={PRODUCT_ICON_LABELS[kind]} size="sm" ink={inkWords} />
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/sale"
                className={`rounded-full px-6 py-3 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 ${
                  inkWords ? "bg-ink text-white hover:bg-ink-soft focus-visible:outline-ink" : "bg-white text-ink hover:bg-cyan hover:text-white focus-visible:outline-white"
                }`}
              >
                Shop the sale
              </Link>
              {cat.slug !== "stickers" && (
                <Link
                  href="/quote"
                  className={`rounded-full border px-6 py-3 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 ${
                    inkWords ? "border-ink/40 hover:border-ink focus-visible:outline-ink" : `border-white/35 hover:border-white ${fill ? "focus-visible:outline-white" : "focus-visible:outline-cyan"}`
                  }`}
                >
                  Get a bulk quote
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Group sections */}
        <div className="row-start-3 flex flex-col gap-14 pt-12 pb-20 lg:col-start-2 lg:row-start-2 lg:pt-14 lg:pb-24">
          {cat.groups.map((g) => (
            <section key={g.slug} id={g.slug} aria-labelledby={`${g.slug}-title`} className="scroll-mt-40">
              <h2 id={`${g.slug}-title`} className="mb-6 font-display text-[clamp(1.19rem,2.04vw,1.61rem)] font-semibold tracking-[-0.02em]">
                {g.name}
              </h2>
              <Carousel labelledBy={`${g.slug}-title`} itemsLabel={g.name.toLowerCase()} inset={false} arrowTop="clamp(5rem, 8vw, 6.5rem)">
                {g.items.map((item) => (
                  <li
                    key={item.slug}
                    className="relative w-[42%] shrink-0 snap-start sm:w-[31%] md:w-[23%] lg:w-[calc((100%-3*1.25rem)/4)]"
                  >
                    <Link
                      href={`/shop/${cat.slug}/${item.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white transition-colors hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan outline-none"
                    >
                      <div className="aspect-square overflow-hidden bg-paper">
                        <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                          <ProductPicture
                            src={item.image}
                            kind={item.art}
                            color={item.color}
                            sizes="(min-width: 1024px) 17rem, (min-width: 768px) 23vw, (min-width: 640px) 31vw, 42vw"
                            artPadding="p-[8%]"
                          />
                        </div>
                      </div>
                      <span className="flex min-h-15 items-center px-4 py-3 text-[15px] font-semibold leading-snug">{item.name}</span>
                    </Link>
                    <FavouriteButton item={toFavourite(cat, item)} className="absolute top-2.5 right-2.5" />
                  </li>
                ))}
              </Carousel>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
