"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { ShopMenuProps } from "@/types/site";
import { focus } from "@/utils/ui";
import { groupHref, useShop } from "./useShop";

/* The Shop menu: groups with their sections down the left on wide screens (like Vistaprint),
   a "Browse" panel above the content on phones. `current` is the section or group being shown. */
export default function ShopMenu({ current }: ShopMenuProps) {
  const { groups, allSections } = useShop();
  const id = useId();
  const [open, setOpen] = useState(false);
  if (!groups.length) return null;
  const slugs = allSections.map((s) => s.slug);

  const list = (
    <ul className="flex flex-col gap-7">
      {groups.map((g) => (
        <li key={g.slug}>
          <p className="text-[15px] font-bold tracking-[-0.01em]">{g.name}</p>
          <ul className="mt-2 flex flex-col">
            {g.sections.map((s) => {
              const on = s.slug === current;
              return (
                <li key={s.id}>
                  <Link
                    href={`/ready-made/c/${s.slug}`}
                    aria-current={on ? "page" : undefined}
                    className={`-mx-2 block rounded-sm px-2 py-1.5 text-[15px] transition-colors ${
                      on ? "bg-cyan/10 font-semibold text-ink" : "text-ink/75 hover:text-ink hover:underline hover:underline-offset-4"
                    } ${focus}`}
                  >
                    {s.name}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href={groupHref(g, slugs)}
                aria-current={g.slug === current ? "page" : undefined}
                className={`-mx-2 mt-1 block rounded-sm px-2 py-1.5 text-[15px] font-semibold text-cyan-ink underline-offset-4 hover:underline ${
                  g.slug === current ? "bg-cyan/10" : ""
                } ${focus}`}
              >
                Shop all {g.name.toLowerCase()}
              </Link>
            </li>
          </ul>
        </li>
      ))}
    </ul>
  );

  return (
    <nav aria-label="Shop sections">
      {/* phones and tablets: a row of section chips, and every group in a panel */}
      <div className="lg:hidden">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            onClick={() => setOpen((o) => !o)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[14px] font-semibold text-white ${focus}`}
          >
            Browse
            <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={open ? "rotate-180" : ""}>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {groups.flatMap((g) => g.sections).map((s) => (
            <Link
              key={s.id}
              href={`/ready-made/c/${s.slug}`}
              aria-current={s.slug === current ? "page" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ring-1 transition-colors ${
                s.slug === current ? "bg-cyan/10 text-ink ring-cyan-ink" : "bg-white text-ink ring-line hover:ring-ink/40"
              } ${focus}`}
            >
              {s.name}
            </Link>
          ))}
        </div>
        <div id={`${id}-panel`} hidden={!open} className="mt-4 rounded-md border border-line p-5">
          {list}
        </div>
      </div>

      {/* wide screens: the menu down the left */}
      <div className="hidden lg:sticky lg:top-40 lg:block">{list}</div>
    </nav>
  );
}
