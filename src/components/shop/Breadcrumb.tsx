import Link from "next/link";
import type { BreadcrumbProps } from "@/types/shop";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

/* Home › Category › … › this page, above the shop pages */
export default function Breadcrumb({ crumbs, current }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="mx-auto max-w-360 px-5 py-3.5 lg:px-10">
      <ol className="flex flex-wrap items-center gap-2 text-[14px]">
        {crumbs.map((crumb) => (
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
          {current}
        </li>
      </ol>
    </nav>
  );
}
