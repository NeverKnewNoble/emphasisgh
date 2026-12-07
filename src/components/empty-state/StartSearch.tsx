import Link from "next/link";
import SearchTermLinks from "@/components/search/SearchTermLinks";
import type { StartSearchProps } from "@/types/search";
import { focus } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { SearchArt } from "./illustrations";

/* The search page before anything has been typed */
export default function StartSearch({ popular, categories }: StartSearchProps) {
  return (
    <EmptyState
      as="h2"
      tone="paper"
      art={<SearchArt />}
      title="What would you like printed?"
      body="Search by product, like flyers or caps, or start from one of the popular searches below."
      actions={<SearchTermLinks terms={popular} />}
    >
      <nav aria-labelledby="start-browse" className="border-t border-line pt-8 text-center">
        <h3 id="start-browse" className="text-[16px] font-semibold">
          Or browse a category
        </h3>
        <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[15px]">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/shop/${c.slug}`} className={`rounded-sm text-cyan-ink underline-offset-4 hover:underline ${focus}`}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </EmptyState>
  );
}
