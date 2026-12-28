"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/hooks/useSession";
import { useSignOut } from "@/hooks/useSignOut";
import type { AccountNavProps } from "@/types/account";
import { initials } from "@/utils/session";
import { focus } from "@/utils/ui";
import AccountUserSkeleton from "@/components/skeleton/account/AccountUserSkeleton";
import { AccountIcon } from "./AccountIcon";

/* Side navigation for the account pages; a scrolling row of tabs on small screens */
export default function AccountNav({ links }: AccountNavProps) {
  const pathname = usePathname();
  const { user: session, isPending } = useSession();
  const signOut = useSignOut();

  return (
    <nav aria-label="Your account" className="lg:sticky lg:top-40">
      {isPending && <AccountUserSkeleton />}
      {session && (
        <div className="mb-6 hidden items-center gap-3 lg:flex">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-cyan text-[17px] font-bold text-white">
            {initials(session.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold">{session.name}</p>
            <p className="truncate text-[14px] text-graphite">{session.email}</p>
          </div>
        </div>
      )}

      <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
        {links.map((l) => {
          const current = pathname === l.href;
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-[16px] whitespace-nowrap transition-colors lg:rounded-md ${
                  current ? "bg-ink font-semibold text-white" : "border border-line text-ink/80 hover:border-ink/30 hover:text-ink lg:border-transparent lg:hover:bg-paper"
                } ${focus}`}
              >
                <span className={current ? "text-white" : "text-graphite"}>
                  <AccountIcon icon={l.icon} />
                </span>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>

      {session && (
        <button
          type="button"
          onClick={() => signOut.mutate()}
          className={`mt-4 hidden w-full items-center gap-3 rounded-md border-t border-line px-4 pt-5 pb-2.5 text-left text-[16px] font-semibold text-graphite hover:text-ink lg:flex ${focus}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
          </svg>
          Sign out
        </button>
      )}
    </nav>
  );
}
