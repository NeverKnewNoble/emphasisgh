"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import AdminSignedOut from "@/components/empty-state/admin/AdminSignedOut";
import { useAdminPreview, useAdminSession } from "@/hooks/useAdmin";
import type { AdminShellProps } from "@/types/admin";
import { adminSignOut, setAdminPreview } from "@/utils/adminSession";
import { initials } from "@/utils/session";
import AdminIcon from "./AdminIcon";
import Switch from "./Switch";

const focusDark = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

/* Staff area frame: ink sidebar with the sections, content on paper.
   Pages render on the server as usual; a browser with no staff session sees the sign-in screen instead.
   TODO: this is not security. Check the staff session on the server for every admin route and action. */
export default function AdminShell({ links, children }: AdminShellProps) {
  const pathname = usePathname();
  const session = useAdminSession();
  const preview = useAdminPreview();
  const [menuOpen, setMenuOpen] = useState(false);

  if (session === false) return <AdminSignedOut />;

  const isCurrent = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-ink px-5 py-3 text-white lg:hidden">
        <Link href="/admin" className={`flex items-center gap-2 rounded-sm ${focusDark}`}>
          <Image src="/brand/emfarsis-mark.svg" alt="" width={48} height={22} className="h-6 w-auto" />
          <span className="text-[15px] font-bold">Admin</span>
        </Link>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          onClick={() => setMenuOpen((o) => !o)}
          className={`grid size-10 place-items-center rounded-md hover:bg-white/10 ${focusDark}`}
        >
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      <aside
        id="admin-sidebar"
        className={`${menuOpen ? "flex" : "hidden"} fixed inset-x-0 top-16 bottom-0 z-30 flex-col bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <Link href="/admin" className={`m-5 hidden items-center gap-2.5 rounded-sm lg:flex ${focusDark}`}>
          <Image src="/brand/emfarsis-mark.svg" alt="" width={56} height={26} className="h-7 w-auto" />
          <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={110} height={24} className="h-4 w-auto brightness-0 invert" />
        </Link>
        <p className="mx-5 mb-2 hidden text-[12px] font-semibold text-white/45 lg:block">Admin</p>

        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-3 lg:py-0">
          <ul className="flex flex-col gap-0.5">
            {links.map((l) => {
              const current = isCurrent(l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={current ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors ${focusDark} ${
                      current ? "bg-white/10 font-semibold text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {current && <span aria-hidden className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-cyan" />}
                    <AdminIcon icon={l.icon} />
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href="/"
            target="_blank"
            className={`mt-4 flex items-center gap-3 rounded-md px-3 py-2.5 text-[14px] text-white/60 hover:text-white ${focusDark}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </svg>
            View the shop
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
        </nav>

        {/* Review-only switch: remove once orders and products come from the database */}
        <div className="mx-3 mb-3 rounded-md bg-white/5 px-3 py-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] leading-tight text-white/80">
              Show sample data
            </span>
            <Switch checked={preview !== "empty"} onChange={(on) => setAdminPreview(on ? "sample" : "empty")} label="Show sample data" />
          </div>
          <p className="mt-1.5 text-[12px] leading-snug text-white/45">Turn off to preview the empty pages.</p>
        </div>

        <div className="flex min-h-[4.5rem] items-center gap-3 border-t border-white/10 px-5 py-4">
          {session && (
            <>
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-cyan text-[13px] font-bold">
                {initials(session.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold">{session.name}</p>
                <p className="truncate text-[12px] text-white/55">{session.role}</p>
              </div>
              <button
                type="button"
                onClick={adminSignOut}
                className={`grid size-9 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white ${focusDark}`}
              >
                <span className="sr-only">Sign out</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
                </svg>
              </button>
            </>
          )}
        </div>
      </aside>

      <main className="min-w-0 px-5 pt-8 pb-20 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-[76rem]">{children}</div>
      </main>
    </div>
  );
}
