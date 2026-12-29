import type { SearchBoxProps } from "@/types/search";
import { focus } from "@/utils/ui";

/* The large search field at the top of the search page. A plain GET form, so it works before scripts load. */
export default function SearchBox({ query }: SearchBoxProps) {
  return (
    <form role="search" action="/search" className="w-full max-w-3xl">
      <label htmlFor="page-search" className="sr-only">
        Search products
      </label>
      <div className="relative flex items-center rounded-full border-2 border-white/15 bg-white transition-colors focus-within:border-cyan">
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="absolute left-5 text-graphite">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id="page-search"
          name="q"
          type="search"
          defaultValue={query}
          // only when there's nothing typed yet, so a results page doesn't jump the screen reader
          autoFocus={!query}
          placeholder="Business cards, banners, T-shirts…"
          className="h-15 w-full rounded-full bg-transparent pl-14 pr-32 text-[17px] text-ink placeholder:text-graphite/80 outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          className={`absolute right-2 h-11 rounded-full bg-orange px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#e65c00] ${focus}`}
        >
          Search
        </button>
      </div>
    </form>
  );
}
