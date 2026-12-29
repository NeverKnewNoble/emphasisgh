"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useSession } from "@/hooks/useSession";
import type { MobileMenuProps } from "@/types/navigation";
import { initials } from "@/utils/session";
import { isActive, MORE_HREFS } from "./CategoryMenu";

const focusRing = "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan";
const row = `flex min-h-12 w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left text-[15px] transition-colors hover:bg-paper ${focusRing}`;
const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/* the current page: tinted, bold, with a bar down its left edge */
const current = (on: boolean, sale = false) =>
  on ? `${sale ? "bg-orange/10" : "bg-cyan/10 text-ink"} font-semibold shadow-[inset_3px_0_0_currentColor]` : "";

function TagIcon() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" {...stroke} strokeWidth="2">
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
      <circle cx="8" cy="8" r="1.6" />
    </svg>
  );
}

/* Phones' account button in the navbar: a round person icon instead of the blue "Sign in" pill.
   Signed out it opens sign-in; signed in it shows your initials and opens your account. */
export function MobileAccountLink() {
  const { user } = useSession();
  return (
    <Link
      href={user ? "/account" : "/auth/login"}
      aria-label={user ? "My account" : "Sign in"}
      className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:text-cyan-deep outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
    >
      {user ? (
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-ink text-[12px] font-bold tracking-wide text-white">
          {initials(user.name)}
        </span>
      ) : (
        <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" {...stroke} strokeWidth="1.7">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      )}
    </Link>
  );
}

/* Phones' menu: the ☰ button and the drawer it opens from the left. A modal <dialog>, so focus stays
   inside and Esc closes it; tapping outside or moving to another page closes it too.
   It lists the same categories as the desktop category bar (and their options), then the "More" links
   and Contact, marking the page you are on. */
export default function MobileMenu({ items }: MobileMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname() ?? "";
  const id = useId();

  const close = () => dialog.current?.close();

  /* a new page: put the drawer away */
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  /* never leave the page locked if the menu goes away while open */
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  const barItems = items.filter((i) => !MORE_HREFS.includes(i.href));
  const moreItems = MORE_HREFS.flatMap((href) => items.filter((i) => i.href === href));

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
          // the page behind stays still while the drawer is open
          document.documentElement.style.overflow = "hidden";
        }}
        className="-ml-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors hover:bg-paper outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan md:hidden"
      >
        <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" {...stroke} strokeWidth="1.9">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <dialog
        ref={dialog}
        id={id}
        aria-label="Menu"
        onClose={() => {
          setOpen(false);
          setExpanded(null);
          document.documentElement.style.overflow = "";
        }}
        // the panel fills the dialog, so a click on the dialog itself is a click on the dark backdrop
        onClick={(e) => e.target === e.currentTarget && close()}
        className="fixed inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-[min(22rem,88vw)] max-w-none overflow-hidden bg-white p-0 text-ink shadow-[24px_0_48px_-24px_rgba(17,17,17,0.45)] transition-[translate] duration-300 ease-out backdrop:bg-black/50 starting:open:-translate-x-full motion-reduce:transition-none md:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5">
            <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={170} height={36} className="h-6 w-auto" />
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-paper outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
            >
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" {...stroke} strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <nav aria-label="Product categories" className="flex-1 overflow-y-auto overscroll-contain pb-6">
            <p className="px-5 pt-5 pb-2 text-[12px] font-semibold tracking-wide text-graphite uppercase">Categories</p>
            <ul>
              {barItems.map((cat) => {
                const active = isActive(pathname, cat.href);
                const isOpen = expanded === cat.href;
                const panelId = `${id}-${cat.slug ?? cat.href}`;
                const picture = cat.picture && (
                  <span aria-hidden className="relative size-9 shrink-0 overflow-hidden rounded-md bg-paper">
                    <Image
                      src={cat.picture.src}
                      alt=""
                      fill
                      sizes="36px"
                      className="object-cover"
                      style={cat.picture.position ? { objectPosition: cat.picture.position } : undefined}
                    />
                  </span>
                );
                // a category with options opens them in place; the rest are plain links
                if (!cat.groups?.length) {
                  return (
                    <li key={cat.href}>
                      <Link
                        href={cat.href}
                        onClick={close}
                        aria-current={active ? "page" : undefined}
                        className={`${row} ${cat.href === "/shop" ? "font-semibold text-orange" : ""} ${current(active)}`}
                      >
                        {picture}
                        {cat.label}
                      </Link>
                    </li>
                  );
                }
                return (
                  <li key={cat.href}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setExpanded((e) => (e === cat.href ? null : cat.href))}
                      className={`${row} ${current(active)}`}
                    >
                      {picture}
                      <span className="flex-1">{cat.label}</span>
                      <svg
                        aria-hidden
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        {...stroke}
                        strokeWidth="2.2"
                        className={`shrink-0 text-graphite transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                    <div id={panelId} hidden={!isOpen} className="border-y border-line bg-paper/60 pb-2">
                      <Link
                        href={cat.href}
                        onClick={close}
                        aria-current={pathname === cat.href ? "page" : undefined}
                        className={`${row} pl-8 font-semibold text-cyan-ink ${current(pathname === cat.href)}`}
                      >
                        All {cat.label.toLowerCase()}
                      </Link>
                      {cat.groups.map((g) => (
                        <div key={g.slug}>
                          <p className="px-8 pt-3 pb-1 text-[13px] font-bold">{g.name}</p>
                          <ul>
                            {g.items.map((item) => {
                              const href = `/shop/${cat.slug}/${item.slug}`;
                              const on = isActive(pathname, href);
                              return (
                                <li key={item.slug}>
                                  <Link
                                    href={href}
                                    onClick={close}
                                    aria-current={on ? "page" : undefined}
                                    className={`${row} min-h-11 pl-8 text-ink/80 ${current(on)}`}
                                  >
                                    {item.name}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>

            {moreItems.length > 0 && (
              <>
                <p className="mt-3 border-t border-line px-5 pt-5 pb-2 text-[12px] font-semibold tracking-wide text-graphite uppercase">More</p>
                <ul>
                  {moreItems.map((item) => {
                    const on = isActive(pathname, item.href);
                    const sale = item.href === "/sale";
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={close}
                          aria-current={on ? "page" : undefined}
                          className={`${row} ${sale ? "font-semibold text-orange" : ""} ${current(on, sale)}`}
                        >
                          {sale && <TagIcon />}
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            <ul className="mt-3 border-t border-line pt-3">
              <li>
                <Link
                  href="/contact"
                  onClick={close}
                  aria-current={isActive(pathname, "/contact") ? "page" : undefined}
                  className={`${row} ${current(isActive(pathname, "/contact"))}`}
                >
                  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" {...stroke} strokeWidth="1.7">
                    <path d="M4 5h16v11H8l-4 4V5Z" />
                    <path d="M8 10h8M8 13h5" />
                  </svg>
                  Contact us
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
