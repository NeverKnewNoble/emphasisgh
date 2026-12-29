import Link from "next/link";
import type { SearchSort, SearchToolbarProps } from "@/types/search";
import { searchHref } from "@/utils/search";
import { focus } from "@/utils/ui";

const SORT_LABELS: Record<SearchSort, string> = {
  best: "Best match",
  "price-low": "Lowest price",
  "price-high": "Highest price",
};

const chip = `inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[14px] font-medium transition-colors ${focus}`;

/* Category chips and sort links. Links rather than inputs, so every view has its own shareable address. */
export default function SearchToolbar({ query, filters, total }: SearchToolbarProps) {
  const active = filters.some((f) => f.slug === query.category) ? query.category : "";
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-center lg:justify-between">
      {filters.length > 1 && (
        <nav aria-label="Filter by category" className="min-w-0">
          <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
            {[{ slug: "", name: "All", count: total }, ...filters].map((f) => {
              const on = f.slug === active;
              return (
                <li key={f.slug || "all"}>
                  <Link
                    href={searchHref(query, { category: f.slug })}
                    aria-current={on ? "page" : undefined}
                    className={`${chip} ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
                  >
                    {f.name}
                    <span className={on ? "text-white/70" : "text-graphite"}>{f.count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <nav aria-label="Sort results" className="no-scrollbar -mx-5 flex shrink-0 items-center gap-1 overflow-x-auto px-5 text-[14px] whitespace-nowrap lg:mx-0 lg:ml-auto lg:px-0">
        <span className="mr-1 text-graphite sm:mr-2">Sort by</span>
        {(Object.keys(SORT_LABELS) as SearchSort[]).map((s) => {
          const on = s === query.sort;
          return (
            <Link
              key={s}
              href={searchHref(query, { sort: s })}
              aria-current={on ? "page" : undefined}
              className={`shrink-0 rounded-sm px-1.5 py-1.5 sm:px-2 ${on ? "font-semibold text-ink underline decoration-orange decoration-2 underline-offset-6" : "text-ink/70 hover:text-ink"} ${focus}`}
            >
              {SORT_LABELS[s]}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
