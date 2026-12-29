import Link from "next/link";
import type { SearchTermLinksProps } from "@/types/search";
import { focus } from "@/utils/ui";

/* Row of one-tap searches, e.g. popular searches or "did you mean" */
export default function SearchTermLinks({ terms }: SearchTermLinksProps) {
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {terms.map((t) => (
        <li key={t}>
          <Link
            href={`/search?q=${encodeURIComponent(t)}`}
            className={`inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-[14px] font-medium transition-colors hover:border-ink ${focus}`}
          >
            {t}
          </Link>
        </li>
      ))}
    </ul>
  );
}
