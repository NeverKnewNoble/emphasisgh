import Link from "next/link";
import type { CategorySidebarProps } from "@/types/shop";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

/* Sidebar list: groups and their items, as on the reference page */
function GroupLinks({ cat, currentSlug, onCategoryPage }: CategorySidebarProps) {
  // on the category page the group links jump down the page; elsewhere they go back to it
  const groupHref = (slug: string) => (onCategoryPage ? `#${slug}` : `/shop/${cat.slug}#${slug}`);
  return (
    <div className="divide-y divide-line">
      {cat.groups.map((g) => (
        <div key={g.slug} className="py-6 first:pt-0 last:pb-0">
          <h3 className="text-[17px] font-bold tracking-[-0.01em]">
            <Link href={groupHref(g.slug)} className={`rounded-sm hover:underline hover:underline-offset-4 ${focus}`}>
              {g.name}
            </Link>
          </h3>
          <ul className="mt-3 flex flex-col">
            {g.items.map((item) => {
              const current = item.slug === currentSlug;
              return (
                <li key={item.slug}>
                  <Link
                    href={`/shop/${cat.slug}/${item.slug}`}
                    aria-current={current ? "page" : undefined}
                    className={`block rounded-sm py-1.5 text-[15px] transition-colors hover:text-cyan-ink ${
                      current ? "font-semibold text-cyan-ink" : "text-ink/80"
                    } ${focus}`}
                  >
                    {item.name}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href={groupHref(g.slug)}
                className={`block rounded-sm py-1.5 text-[15px] font-semibold text-cyan-ink hover:underline hover:underline-offset-4 ${focus}`}
              >
                {g.allLabel}
              </Link>
            </li>
          </ul>
        </div>
      ))}
    </div>
  );
}

/* The category's group list: a collapsible panel on small screens, an open card on desktop.
   The caller places it (the <aside> and its grid position stay on the page). */
export default function CategorySidebar(props: CategorySidebarProps) {
  const { cat } = props;
  return (
    <>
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
          <GroupLinks {...props} />
        </div>
      </details>

      <nav
        aria-label={`${cat.name} sections`}
        className="hidden rounded-md bg-white p-8 shadow-[0_24px_60px_-30px_rgba(17,17,17,0.35)] ring-1 ring-line lg:block"
      >
        <h2 className="border-b border-line pb-6 font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.02em]">
          {props.onCategoryPage ? (
            cat.name
          ) : (
            <Link href={`/shop/${cat.slug}`} className={`rounded-sm hover:underline hover:underline-offset-4 ${focus}`}>
              {cat.name}
            </Link>
          )}
        </h2>
        <div className="pt-6">
          <GroupLinks {...props} />
        </div>
      </nav>
    </>
  );
}
