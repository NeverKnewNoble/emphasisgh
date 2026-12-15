"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CategoryMenuProps } from "@/types/navigation";

const tab =
  "relative flex items-center gap-1 px-3 py-3.5 text-[16px] whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:transition-transform outline-none focus-visible:after:scale-x-100 xl:px-2.5";

/* The category bar under the navbar. Each category opens a panel with its options
   (e.g. Stationery → Letterheads, Envelopes, Notepads…): on hover with a mouse,
   on click or tap everywhere. */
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
        {items.map((cat) => (
          <li key={cat.href} className="shrink-0" onPointerEnter={hoverOpen(cat.groups ? cat.href : null)}>
            {cat.groups ? (
              <button
                type="button"
                aria-expanded={open === cat.href}
                aria-controls="category-panel"
                onClick={() => setOpen((o) => (o === cat.href ? null : cat.href))}
                className={`${tab} text-ink/80 after:bg-cyan hover:text-ink hover:after:scale-x-100 ${
                  open === cat.href ? "text-ink after:scale-x-100" : "after:scale-x-0"
                }`}
              >
                {cat.label}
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
                className={`${tab} after:scale-x-0 hover:after:scale-x-100 ${
                  cat.href === "/shop" ? "font-semibold text-orange after:bg-orange" : "text-ink/80 after:bg-cyan hover:text-ink"
                }`}
              >
                {cat.label}
              </Link>
            )}
          </li>
        ))}
      </ul>

      {current?.groups && (
        <div
          id="category-panel"
          className="animate-pop-in absolute inset-x-0 top-full z-50 max-h-[70svh] overflow-y-auto border-y border-line bg-white shadow-[0_24px_40px_-24px_rgba(17,17,17,0.35)]"
        >
          <div className="mx-auto grid max-w-360 gap-8 px-5 py-8 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_17rem] lg:px-10">
            {current.groups.map((g) => (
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
            <Link
              href={current.href}
              onClick={() => setOpen(null)}
              className="group flex flex-col justify-between rounded-md bg-ink p-6 text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan sm:col-span-2 lg:col-span-1 lg:col-start-4"
            >
              <span className="text-[15px] font-semibold text-cyan">Shop the range</span>
              <span className="mt-6 flex items-center justify-between gap-3 font-display text-[19px] font-bold leading-tight">
                All {current.label.toLowerCase()}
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
