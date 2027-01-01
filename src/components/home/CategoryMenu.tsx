"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CategoryLabelProps, CategoryMenuItem, CategoryMenuProps, CategoryPictureProps } from "@/types/navigation";

const tab =
  "relative flex items-center gap-1.5 px-3 py-2.5 text-[15px] leading-[1.2] transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:transition-transform outline-none focus-visible:after:scale-x-100 xl:px-2.5";

/* A category tab with a panel: the same look as `tab`, but the padding sits on its
   two parts (the name link and the chevron button), so the overall size is unchanged */
const tabBox =
  "relative flex items-stretch text-[15px] leading-[1.2] transition-colors after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:transition-transform";

/* These sit in the "More" dropdown at the end of the bar instead of making the bar scroll */
/* in the order they are listed under More: Deals first */
export const MORE_HREFS = ["/sale", "/ready-made", "/training"];
const MORE = "more";

/* The page you are on: /shop/large-format and /shop/large-format/banners both mark Large Format.
   All Products (/shop) only counts on /shop itself, or every category page would mark it too.
   The phone menu (MobileMenu) marks the current page the same way. */
export function isActive(pathname: string, href: string) {
  if (href === "/shop") return pathname === "/shop";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
      <circle cx="8" cy="8" r="1.6" />
    </svg>
  );
}

/* A name can only break in one place, the gap nearest its middle: "Graphic Design" over "Services".
   It stays on one line while its tab has room; the bar (below) decides when it doesn't.
   Short names like "All Products" never break. */
function CategoryLabel({ text }: CategoryLabelProps) {
  const words = text.split(" ");
  const halves = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longest = (h: string[]) => Math.max(h[0].length, h[1].length);
  const best = halves.sort((a, b) => longest(a) - longest(b))[0];
  if (!best || text.length <= 12) return <span className="whitespace-nowrap">{text}</span>;
  return (
    <span className="text-left">
      <span className="whitespace-nowrap">{best[0]}</span> <span className="whitespace-nowrap">{best[1]}</span>
    </span>
  );
}

function CategoryPicture({ picture, sizes, className = "" }: CategoryPictureProps) {
  return (
    <div className={`relative overflow-hidden bg-paper ${className}`}>
      <Image
        src={picture.src}
        alt=""
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-300 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        style={picture.position ? { objectPosition: picture.position } : undefined}
      />
    </div>
  );
}

/* The category bar under the navbar. Clicking a category name opens its page;
   its panel of options (e.g. Stationery → Letterheads, Envelopes, Notepads…) opens on
   hover with a mouse, or with the chevron beside the name on touch and keyboard.
   All Products opens a panel of every category.
   Ready-made, Deals and Training are in a "More" dropdown that stays at the right end.
   Computers and tablets only: phones get the same links in the ☰ drawer (MobileMenu). */
export default function CategoryMenu({ items }: CategoryMenuProps) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname() ?? "";
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const hoverOpen = (href: string | null) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen(href), href ? 120 : 200);
  };

  const current = items.find((i) => i.href === open);
  const barItems = items.filter((i) => !MORE_HREFS.includes(i.href));
  /* flex-shrink for a tab: each name gives way 10,000 times as readily as the next shorter one, so a
     shorter name keeps its line until the longer ones are on two. Capped to stay a valid CSS number. */
  const shortestFirst = [...barItems].sort((a, b) => a.label.length - b.label.length);
  const shrinkOf = (item: CategoryMenuItem) => 10_000 ** Math.min(shortestFirst.indexOf(item), 9);
  const moreItems = MORE_HREFS.flatMap((href) => items.filter((i) => i.href === href));
  const moreOpen = open === MORE;
  const moreActive = moreItems.some((i) => isActive(pathname, i.href));

  return (
    <nav ref={root} aria-label="Product categories" className="relative hidden border-t border-line md:block" onPointerLeave={hoverOpen(null)}>
      <div className="mx-auto flex max-w-360 items-stretch px-3 lg:px-8">
        {/* Each tab can shrink from its one-line width to its two-line width, longest name first
            (shrinkOf). The bar scrolls sideways only once they have all given way. */}
        <ul className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto lg:justify-between">
          {barItems.map((cat) => {
            const all = cat.href === "/shop";
            const hasPanel = Boolean(cat.groups || cat.categories);
            const active = isActive(pathname, cat.href);
            return (
              <li key={cat.href} className="flex" style={{ flexShrink: shrinkOf(cat) }} onPointerEnter={hoverOpen(hasPanel ? cat.href : null)}>
                {hasPanel ? (
                  /* One tab made of two parts: the name links to the category page,
                     the chevron opens the panel for touch and keyboard (a mouse opens it on hover).
                     The wrapper carries the tab look so the underline runs under both. */
                  <div
                    className={`${tabBox} hover:after:scale-x-100 has-focus-visible:after:scale-x-100 ${
                      all ? "font-semibold text-orange after:bg-orange" : "text-ink/80 after:bg-cyan hover:text-ink"
                    } ${active && !all ? "bg-cyan/10 font-semibold text-ink" : ""} ${
                      open === cat.href || active ? `${all ? "" : "text-ink"} after:scale-x-100` : "after:scale-x-0"
                    }`}
                  >
                    <Link
                      href={cat.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => {
                        clearTimeout(hoverTimer.current);
                        setOpen(null);
                      }}
                      className="flex items-center py-2.5 pr-0.5 pl-3 outline-none xl:pl-2.5"
                    >
                      <CategoryLabel text={cat.label} />
                    </Link>
                    <button
                      type="button"
                      aria-expanded={open === cat.href}
                      aria-controls="category-panel"
                      aria-label={`Show ${cat.label} options`}
                      onClick={() => {
                        clearTimeout(hoverTimer.current);
                        setOpen((o) => (o === cat.href ? null : cat.href));
                      }}
                      className="flex items-center rounded-sm py-2.5 pr-3 pl-1 opacity-70 transition-opacity outline-none hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan xl:pr-2.5"
                    >
                      <Chevron open={open === cat.href} />
                    </button>
                  </div>
                ) : (
                  <Link
                    href={cat.href}
                    aria-current={active ? "page" : undefined}
                    className={`${tab} hover:after:scale-x-100 ${active ? "after:scale-x-100" : "after:scale-x-0"} ${
                      cat.href === "/sale"
                        ? `gap-1.5 font-semibold text-orange after:bg-orange ${active ? "bg-orange/10" : ""}`
                        : `after:bg-cyan hover:text-ink ${active ? "bg-cyan/10 font-semibold text-ink" : "text-ink/80"}`
                    }`}
                  >
                    {cat.href === "/sale" && <TagIcon />}
                    <CategoryLabel text={cat.label} />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>

        {moreItems.length > 0 && (
          <div className="relative flex shrink-0 border-l border-line pl-1 lg:ml-2 lg:pl-2" onPointerEnter={hoverOpen(MORE)}>
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="category-more"
              onClick={() => setOpen((o) => (o === MORE ? null : MORE))}
              className={`${tab} hover:after:scale-x-100 after:bg-cyan ${moreActive ? "bg-cyan/10 font-semibold" : ""} ${
                moreOpen || moreActive ? "text-ink after:scale-x-100" : "text-ink/80 after:scale-x-0 hover:text-ink"
              }`}
            >
              More
              <Chevron open={moreOpen} />
            </button>

            {/* Always rendered so it can animate out as well as in */}
            <ul
              id="category-more"
              inert={!moreOpen}
              className={`absolute top-full right-0 z-50 mt-1 w-56 origin-top-right rounded-md border border-line bg-white p-1.5 shadow-[0_18px_36px_-18px_rgba(17,17,17,0.4)] transition-[opacity,scale,translate,visibility] duration-200 ease-out motion-reduce:transition-none ${
                moreOpen ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-1 scale-95 opacity-0"
              }`}
            >
              {moreItems.map((item, i) => (
                <li
                  key={item.href}
                  style={{ transitionDelay: moreOpen ? `${40 + i * 40}ms` : "0ms" }}
                  className={`transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none ${
                    moreOpen ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"
                  }`}
                >
                  <Link
                    href={item.href}
                    onClick={() => setOpen(null)}
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-sm px-3 py-2.5 text-[15px] transition-colors hover:bg-paper outline-none focus-visible:outline-2 focus-visible:outline-cyan ${
                      item.href === "/sale" ? "font-semibold text-orange" : "text-ink/80 hover:text-ink"
                    } ${
                      isActive(pathname, item.href)
                        ? `${item.href === "/sale" ? "bg-orange/10" : "bg-cyan/10 font-semibold text-ink"} shadow-[inset_3px_0_0_currentColor]`
                        : ""
                    }`}
                  >
                    {item.href === "/sale" && <TagIcon />}
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {current && (current.groups || current.categories) && (
        <div
          id="category-panel"
          className="animate-pop-in absolute inset-x-0 top-full z-50 max-h-[70svh] overflow-y-auto border-y border-line bg-white shadow-[0_24px_40px_-24px_rgba(17,17,17,0.35)]"
        >
          <div className="mx-auto grid max-w-360 gap-8 px-5 py-8 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_17rem] lg:px-10">
            {current.groups?.map((g) => (
              <div key={g.slug}>
                <h2 className="font-display text-[16px] font-bold tracking-[-0.01em]">{g.name}</h2>
                <ul className="mt-3 flex flex-col">
                  {g.items.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`/shop/${current.slug}/${item.slug}`}
                        onClick={() => setOpen(null)}
                        className="block rounded-sm py-1.5 text-[15px] text-ink/80 transition-[color,translate] hover:translate-x-1 hover:text-cyan-ink motion-reduce:hover:translate-x-0 outline-none focus-visible:outline-2 focus-visible:outline-cyan"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {current.categories && (
              <ul className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-3 lg:col-span-3 lg:grid-cols-4">
                {current.categories.map((c) => (
                  <li key={c.href}>
                    <Link
                      href={c.href}
                      onClick={() => setOpen(null)}
                      className="group flex h-full flex-col overflow-hidden rounded-md border border-line transition-colors hover:border-ink/40 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
                    >
                      {c.picture && (
                        <CategoryPicture picture={c.picture} sizes="(min-width: 1024px) 15rem, 45vw" className="aspect-4/3" />
                      )}
                      <span className="px-3 py-2.5 text-[14px] font-semibold leading-snug">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <Link
              href={current.href}
              onClick={() => setOpen(null)}
              className="group flex flex-col rounded-md bg-ink p-4 text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan sm:col-span-2 lg:col-span-1 lg:col-start-4 lg:self-start"
            >
              {current.picture && (
                <CategoryPicture
                  picture={current.picture}
                  sizes="(min-width: 1024px) 16rem, 90vw"
                  className="aspect-4/3 rounded-sm"
                />
              )}
              <span className="mt-4 px-2 text-[14px] font-semibold text-cyan">Shop the range</span>
              <span className="mt-1 flex items-center justify-between gap-3 px-2 pb-2 font-display text-[18px] font-bold leading-tight">
                {current.categories ? "All products" : `All ${current.label.toLowerCase()}`}
                <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="shrink-0 transition-transform group-hover:translate-x-1">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
