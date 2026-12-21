import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import NoSearchResults from "@/components/empty-state/NoSearchResults";
import StartSearch from "@/components/empty-state/StartSearch";
import ProductArt from "@/components/products/ProductArt";
import SearchBox from "@/components/search/SearchBox";
import SearchResultCard from "@/components/search/SearchResultCard";
import SearchToolbar from "@/components/search/SearchToolbar";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import type { SearchContentProps } from "@/types/search";
import { pluralise } from "@/utils/format";
import { CATEGORIES, CONTACT, HEADER_PHOTOS, POPULAR_SEARCHES } from "@/utils/sampleData";
import { readSearchQuery, searchProducts } from "@/utils/search";
import { focus } from "@/utils/ui";

export const metadata: Metadata = {
  title: "Search | EMFARSIS",
  description: "Search business cards, flyers, banners, T-shirts, mugs and every other product we print.",
  // results pages change with every query, so keep them out of search engines
  robots: { index: false, follow: true },
};

/* The query is read inside <Suspense> so the page frame shows instantly */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="overflow-x-clip bg-white">
      <Suspense fallback={<SearchSkeleton />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function SearchSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading search results">
      <div className="bg-ink">
        <div className="mx-auto max-w-360 px-5 py-12 lg:px-10 lg:py-14">
          <div className="h-10 w-72 max-w-full rounded-md bg-white/10" />
          <div className="mt-8 h-15 max-w-3xl rounded-full bg-white/10" />
        </div>
      </div>
      <ul className="mx-auto grid max-w-360 grid-cols-2 gap-4 px-5 py-12 sm:grid-cols-3 lg:grid-cols-4 lg:px-10 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i} className="aspect-[4/5] animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
        ))}
      </ul>
    </div>
  );
}

async function SearchContent({ searchParams }: SearchContentProps) {
  const query = readSearchQuery(await searchParams);
  const { results, total, filters, categories, suggestions } = searchProducts(query);

  return (
    <>
      <header className="relative isolate overflow-hidden bg-ink text-white">
        <HeaderPhoto photo={HEADER_PHOTOS.search} />
        <div className="mx-auto max-w-360 px-5 py-12 lg:px-10 lg:py-14">
          {query.q ? (
            <>
              <h1 className="max-w-[28ch] font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance break-words">
                Results for “{query.q}”
              </h1>
              <p className="mt-2 text-[17px] text-white/70" role="status">
                {total === 0
                  ? "No products found"
                  : `${pluralise(total, "product")}${filters.length > 1 ? ` in ${filters.length} categories` : ""}`}
              </p>
            </>
          ) : (
            <h1 className="font-display text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.02em]">Search the shop</h1>
          )}
          <div className="mt-8">
            <SearchBox query={query.q} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-360 px-5 pt-10 pb-24 lg:px-10">
        {!query.q ? (
          <StartSearch popular={POPULAR_SEARCHES} categories={CATEGORIES.map(({ slug, name }) => ({ slug, name }))} />
        ) : total === 0 ? (
          <NoSearchResults query={query.q} suggestions={suggestions} popular={POPULAR_SEARCHES} whatsapp={CONTACT.whatsapp} />
        ) : (
          <>
            {categories.length > 0 && (
              <section aria-labelledby="match-categories" className="mb-10">
                <h2 id="match-categories" className="mb-4 text-[19px] font-bold tracking-[-0.01em]">
                  Shop the whole category
                </h2>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((c) => (
                    <li key={c.slug} className="min-w-0">
                      <Link
                        href={`/shop/${c.slug}`}
                        className={`group flex items-center gap-4 rounded-md border border-line p-3 pr-5 transition-colors hover:border-ink ${focus}`}
                      >
                        <span className="size-16 shrink-0 rounded-sm bg-paper p-2">
                          <ProductArt kind={c.art} color={c.color} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[17px] font-semibold group-hover:underline group-hover:underline-offset-4">{c.name}</span>
                          <span className="block text-[15px] text-graphite">{pluralise(c.count, "product")}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="results-title">
              <h2 id="results-title" className="sr-only">
                Products
              </h2>
              <SearchToolbar query={query} filters={filters} total={total} />
              <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {results.map((r) => (
                  <SearchResultCard key={r.id} result={r} />
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </>
  );
}
