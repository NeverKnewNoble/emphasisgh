import type { Metadata } from "next";
import Link from "next/link";
import ProductPicture from "@/components/products/ProductPicture";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import ProductIcon from "@/components/ui/ProductIcon";
import { listShopCategories } from "@/app/api/_lib/catalog";
import { productParams } from "@/utils/catalog";
import { CATEGORY_ICONS, HEADER_PHOTOS } from "@/utils/sampleData";

export const metadata: Metadata = {
  title: "All products | EMFARSIS",
  description: "Every printed product we make, from business cards and flyers to banners, T-shirts, mugs and stickers.",
};

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

export default async function AllProductsPage() {
  const categories = await listShopCategories();
  const productCount = productParams(categories).length;

  return (
    <div className="overflow-x-clip bg-white">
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
            All products
          </li>
        </ol>
      </nav>

      {/* Header band with one tile per category */}
      <header className="relative isolate overflow-hidden bg-ink text-white">
        <HeaderPhoto photo={HEADER_PHOTOS.shop} />
        <div className="mx-auto flex max-w-360 flex-col gap-10 px-5 py-12 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:py-16">
          <div className="max-w-136">
            <h1 className="font-display text-[clamp(1.87rem,3.74vw,3.06rem)] font-semibold leading-[1.02] tracking-tight">All products</h1>
            <p className="mt-5 text-[clamp(0.85rem,1.1vw,0.96rem)] leading-relaxed text-white/75">
              {productCount} things we can print for you, in {categories.length} categories. Pick a category to see every option, or jump straight to a product.
            </p>
          </div>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-7 lg:w-xl lg:shrink-0">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <a href={`#${cat.slug}`} className={`group flex flex-col items-center gap-2 rounded-md text-center focus-visible:outline-white ${focus}`}>
                  <span className="grid size-16 place-items-center rounded-2xl bg-ink/40 text-white ring-1 ring-white/30 backdrop-blur-md transition-[background-color,translate] group-hover:-translate-y-1 group-hover:bg-ink/60 motion-reduce:group-hover:translate-y-0">
                    <ProductIcon kind={CATEGORY_ICONS[cat.slug] ?? cat.highlights[0].art} size={30} />
                  </span>
                  <span className="text-[12px] leading-tight font-medium text-white [text-shadow:0_1px_8px_rgb(17_17_17/0.9)]">{cat.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </header>

      {/* One block per category: its groups and every item */}
      <div className="mx-auto max-w-360 divide-y divide-line px-5 pb-24 lg:px-10">
        {categories.map((cat) => {
          const h = cat.highlights[1] ?? cat.highlights[0];
          /* the first photo among the category's products; its drawing without one */
          const photo = cat.groups.flatMap((g) => g.items).find((i) => i.image)?.image;
          return (
            <section
              key={cat.slug}
              id={cat.slug}
              aria-labelledby={`${cat.slug}-title`}
              className="grid scroll-mt-40 gap-8 py-14 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14"
            >
              <Link href={`/shop/${cat.slug}`} className={`group flex items-center gap-5 rounded-md lg:block ${focus}`} tabIndex={-1} aria-hidden>
                <span className={`block aspect-square w-24 shrink-0 overflow-hidden rounded-md sm:w-28 lg:aspect-4/5 lg:w-full ${h.tone}`}>
                  <span className="block h-full w-full transition-transform duration-300 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                    <ProductPicture src={photo} kind={h.art} color={h.color} sizes="(min-width: 1024px) 22rem, 7rem" artPadding="p-3 lg:p-8" />
                  </span>
                </span>
              </Link>

              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                  <h2 id={`${cat.slug}-title`} className="font-display text-[clamp(1.27rem,2.21vw,1.78rem)] font-semibold tracking-[-0.02em]">
                    <Link href={`/shop/${cat.slug}`} className={`rounded-sm hover:underline hover:underline-offset-4 ${focus}`}>
                      {cat.name}
                    </Link>
                  </h2>
                  <Link
                    href={`/shop/${cat.slug}`}
                    className={`inline-flex items-center gap-1.5 rounded-sm text-[15px] font-semibold text-cyan-ink hover:underline hover:underline-offset-4 ${focus}`}
                  >
                    Shop all {cat.name.toLowerCase()}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </Link>
                </div>
                <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed text-graphite">{cat.intro}</p>

                <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                  {cat.groups.map((g) => (
                    <div key={g.slug}>
                      <h3 className="border-b border-line pb-3 text-[16px] font-bold">
                        <Link href={`/shop/${cat.slug}#${g.slug}`} className={`rounded-sm hover:underline hover:underline-offset-4 ${focus}`}>
                          {g.name}
                        </Link>
                      </h3>
                      <ul className="mt-2">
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
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
