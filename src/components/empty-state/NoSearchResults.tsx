import Link from "next/link";
import SearchTermLinks from "@/components/search/SearchTermLinks";
import type { NoSearchResultsProps } from "@/types/search";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { SearchArt } from "./illustrations";

/* A search that matched no products */
export default function NoSearchResults({ query, suggestions, popular, whatsapp }: NoSearchResultsProps) {
  const ask = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello EMFARSIS, do you print ${query}?`)}`;
  return (
    <EmptyState
      as="h2"
      tone="orange"
      art={<SearchArt />}
      title={`No products match “${query}”`}
      body={
        suggestions.length > 0
          ? "Check the spelling, or try one of these:"
          : "Check the spelling or try a more general word, like “cards” instead of “visiting cards”. We also take custom jobs, so ask us if you can't find it."
      }
      actions={
        <div className="flex flex-col items-center gap-8">
          {suggestions.length > 0 && <SearchTermLinks terms={suggestions} />}
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/shop" className={primaryButton}>
              Browse all products
            </Link>
            <a href={ask} target="_blank" rel="noopener noreferrer" className={ghostButton}>
              Ask us on WhatsApp
            </a>
          </div>
        </div>
      }
    >
      <div className="border-t border-orange/15 pt-8 text-center">
        <h3 className="mb-4 text-[16px] font-semibold">Popular searches</h3>
        <SearchTermLinks terms={popular} />
      </div>
    </EmptyState>
  );
}
