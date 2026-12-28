"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useFavourites } from "@/hooks/useFavourites";
import { useSession } from "@/hooks/useSession";
import { useMergeAfterGoogle } from "@/hooks/useSignIn";
import { useSignOut } from "@/hooks/useSignOut";
import type { AccountMenuProps } from "@/types/account";
import { initials } from "@/utils/session";
import AccountMenuSkeleton from "@/components/skeleton/account/AccountMenuSkeleton";
import { AccountIcon } from "./AccountIcon";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan";
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function SignInLink() {
  return (
    <Link
      href="/auth/login"
      className={`flex items-center gap-2 whitespace-nowrap rounded-full bg-cyan px-3.5 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-cyan-deep sm:px-5 ${focus}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} strokeWidth={2} aria-hidden>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
      Sign in
    </Link>
  );
}

/* Navbar account control: "Sign in" when signed out, a dropdown of account pages when signed in */
export default function AccountMenu({ links }: AccountMenuProps) {
  const { user: session, isPending } = useSession();
  useMergeAfterGoogle(session);
  const signOut = useSignOut();
  const favourites = useFavourites();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // close on outside click, Escape, or when focus leaves the menu
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onFocus = (e: FocusEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  // unknown during the server render: keep the space so the bar doesn't jump
  if (isPending) return <AccountMenuSkeleton />;
  if (!session) return <SignInLink />;

  const firstName = session.name.split(" ")[0];
  const favCount = favourites?.length ?? 0;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5 text-[15px] font-semibold transition-colors hover:bg-paper aria-expanded:bg-paper ${focus}`}
      >
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-ink text-[13px] font-bold tracking-wide text-white">
          {initials(session.name)}
        </span>
        <span className="hidden flex-col items-start leading-tight lg:flex">
          <span className="text-[13px] font-normal text-graphite">Hello, {firstName}</span>
          <span>My account</span>
        </span>
        <span className="sr-only lg:hidden">My account</span>
        <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} strokeWidth={2} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute top-[calc(100%+0.75rem)] right-0 z-50 w-[min(19rem,calc(100vw-2.5rem))] overflow-hidden rounded-md bg-white shadow-[0_24px_60px_-20px_rgba(17,17,17,0.35)] ring-1 ring-line"
      >
        <div className="flex items-center gap-3 border-b border-line bg-paper px-5 py-4">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-cyan text-[16px] font-bold text-white">
            {initials(session.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[16px] font-semibold">{session.name}</p>
            <p className="truncate text-[14px] text-graphite">{session.email}</p>
          </div>
        </div>

        <nav aria-label="Your account">
          <ul className="py-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-5 py-2.5 text-[16px] transition-colors outline-none hover:bg-paper focus-visible:bg-paper focus-visible:underline"
                >
                  <span className="text-graphite">
                    <AccountIcon icon={l.icon} />
                  </span>
                  <span className="flex-1">{l.label}</span>
                  {l.icon === "favourites" && favCount > 0 && (
                    <span className="rounded-full bg-orange px-2 py-0.5 text-[13px] font-bold text-white">{favCount}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-line p-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              signOut.mutate();
            }}
            className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-[16px] font-semibold outline-none hover:bg-paper focus-visible:bg-paper focus-visible:underline"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden className="text-graphite">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
            </svg>
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
