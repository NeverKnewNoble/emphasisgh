"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CategoryLabelProps, CategoryMenuProps, CategoryPictureProps } from "@/types/navigation";

const tab =
  "relative flex items-center gap-1.5 px-3 py-2.5 text-[16px] leading-[1.2] whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:transition-transform outline-none focus-visible:after:scale-x-100 xl:px-2.5";

/* Long names sit on two lines, broken before the "&": "Business Cards" over "& Stationery" */
function CategoryLabel({ text }: CategoryLabelProps) {
  const at = text.indexOf(" & ");
  if (at < 0) return <span>{text}</span>;
  return (
    <span className="flex flex-col text-left">
      <span>{text.slice(0, at)}</span>
      <span>{text.slice(at + 1)}</span>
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

/* The category bar under the navbar. Each category opens a panel with its options
   (e.g. Stationery → Letterheads, Envelopes, Notepads…): on hover with a mouse,
   on click or tap everywhere. All Products opens a panel of every category. */
export default function CategoryMenu({ items }: CategoryMenuProps) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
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

  return (
    <nav ref={root} aria-label="Product categories" className="relative border-t border-line" onPointerLeave={hoverOpen(null)}>
      <ul className="no-scrollbar mx-auto flex max-w-360 gap-1 overflow-x-auto px-3 lg:justify-between lg:px-8">
        {items.map((cat) => {
          const all = cat.href === "/shop";
          const hasPanel = Boolean(cat.groups || cat.categories);
          return (
            <li key={cat.href} className="flex shrink-0" onPointerEnter={hoverOpen(hasPanel ? cat.href : null)}>
              {hasPanel ? (
                <button
                  type="button"
                  aria-expanded={open === cat.href}
                  aria-controls="category-panel"
                  onClick={() => setOpen((o) => (o === cat.href ? null : cat.href))}
                  className={`${tab} hover:after:scale-x-100 ${
                    all ? "font-semibold text-orange after:bg-orange" : "text-ink/80 after:bg-cyan hover:text-ink"
                  } ${open === cat.href ? `${all ? "" : "text-ink"} after:scale-x-100` : "after:scale-x-0"}`}
                >
                  <CategoryLabel text={cat.label} />
                  <svg
                    aria-hidden
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    className={`transition-transform duration-200 ${open === cat.href ? "rotate-180" : ""}`}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              ) : (
                <Link
                  href={cat.href}
                  className={
                    cat.href === "/sale"
                      ? `${tab} gap-1.5 font-semibold text-orange after:scale-x-0 after:bg-orange hover:after:scale-x-100`
                      : `${tab} text-ink/80 after:scale-x-0 after:bg-cyan hover:text-ink hover:after:scale-x-100`
                  }
                >
                  {cat.href === "/sale" && (
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
                      <circle cx="8" cy="8" r="1.6" />
                    </svg>
                  )}
                  <CategoryLabel text={cat.label} />
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      {current && (current.groups || current.categories) && (
        <div
          id="category-panel"
          className="animate-pop-in absolute inset-x-0 top-full z-50 max-h-[70svh] overflow-y-auto border-y border-line bg-white shadow-[0_24px_40px_-24px_rgba(17,17,17,0.35)]"
        >
          <div className="mx-auto grid max-w-360 gap-8 px-5 py-8 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_17rem] lg:px-10">
            {current.groups?.map((g) => (
              <div key={g.slug}>
                <h2 className="font-display text-[17px] font-bold tracking-[-0.01em]">{g.name}</h2>
                <ul className="mt-3 flex flex-col">
                  {g.items.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`/shop/${current.slug}/${item.slug}`}
                        onClick={() => setOpen(null)}
                        className="block rounded-sm py-1.5 text-[16px] text-ink/80 transition-[color,translate] hover:translate-x-1 hover:text-cyan-ink motion-reduce:hover:translate-x-0 outline-none focus-visible:outline-2 focus-visible:outline-cyan"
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
                        <CategoryPicture picture={c.picture} sizes="(min-width: 1024px) 15rem, 45vw" className="aspect-[4/3]" />
                      )}
                      <span className="px-3 py-2.5 text-[15px] font-semibold leading-snug">{c.name}</span>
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
                  className="aspect-[4/3] rounded-sm"
                />
              )}
              <span className="mt-4 px-2 text-[15px] font-semibold text-cyan">Shop the range</span>
              <span className="mt-1 flex items-center justify-between gap-3 px-2 pb-2 font-display text-[19px] font-bold leading-tight">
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
