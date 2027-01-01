"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import ProductPicture from "@/components/products/ProductPicture";
import { catalogQueries } from "@/queries/catalog";
import { errorManager } from "@/services";
import type { SearchMatchesProps, SearchPick } from "@/types/navigation";
import { formatCedi, pluralise } from "@/utils/format";
import { POPULAR_SEARCHES } from "@/utils/sampleData";
import { textLink } from "@/utils/ui";

/* The contents of the search drop-down (SearchForm): popular searches, product rows and live matches */

const SHOWN = 6;
const focusRing = "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan";

export const panelHeading = "text-[13px] font-semibold text-graphite";
export const searchLink = (q: string) => `/search?q=${encodeURIComponent(q)}`;

export function PopularSearches({ onNavigate }: Pick<SearchMatchesProps, "onNavigate">) {
  return (
    <div>
      <p className={panelHeading}>Popular searches</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {POPULAR_SEARCHES.map((t) => (
          <li key={t}>
            <Link
              href={searchLink(t)}
              onClick={onNavigate}
              className={`flex min-h-10 items-center rounded-md border border-line px-3 text-[14px] transition-colors hover:border-ink ${focusRing}`}
            >
              {t}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Product rows with photo and price: one column, or two when the drop-down is wide enough */
export function ProductRows({ items, onNavigate }: { items: SearchPick[] } & Pick<SearchMatchesProps, "onNavigate">) {
  return (
    <ul className="-mx-2 grid gap-x-2 @xl:grid-cols-2">
      {items.map((p) => (
        <li key={p.href} className="min-w-0">
          <Link
            href={p.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-paper ${focusRing}`}
          >
            <span aria-hidden className="size-14 shrink-0 overflow-hidden rounded-md bg-paper">
              <ProductPicture src={p.image} kind={p.art} color={p.color} sizes="56px" />
            </span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-[15px] leading-snug font-semibold">{p.name}</span>
              <span className="mt-0.5 block text-[14px]">
                From {formatCedi(p.price)}
                <span className="text-graphite"> per {p.unitLabel}</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* Products matching what is typed. Mounted only after someone types: useQuery reads the clock,
   which the prerendered shop pages can't do (see useSiteContent).
   `term` is empty until the first pause in typing. */
export default function SearchMatches({ term, onNavigate }: SearchMatchesProps) {
  const { data, error, isPlaceholderData, refetch } = useQuery({
    ...catalogQueries.search({ q: term, sort: "best" }),
    placeholderData: keepPreviousData,
  });

  if (error)
    return (
      <div role="alert" className="text-[15px]">
        <p className="font-semibold text-[#c8102e]">{errorManager.message(error)}</p>
        <button type="button" onClick={() => void refetch()} className={`mt-2 ${textLink}`}>
          Try again
        </button>
      </div>
    );

  const none = data?.results.length === 0;
  return (
    <>
      {/* one line that stays in place, so screen readers hear it change; the count is only for them */}
      <p role="status" className={data && !none ? "sr-only" : "text-[15px] text-graphite"}>
        {!data
          ? "Looking for products…"
          : none
            ? "No products found. Check the spelling or try one of these."
            : isPlaceholderData
              ? ""
              : `${pluralise(data.results.length, "product")} found`}
      </p>
      {none && <PopularSearches onNavigate={onNavigate} />}
      {data && !none && (
        <>
          <ProductRows items={data.results.slice(0, SHOWN)} onNavigate={onNavigate} />
          <Link href={searchLink(term)} onClick={onNavigate} className={`self-start text-[15px] wrap-anywhere ${textLink}`}>
            See all results for “{term}”
          </Link>
        </>
      )}
    </>
  );
}
