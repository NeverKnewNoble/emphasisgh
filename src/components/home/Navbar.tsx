import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import AccountMenu from "@/components/account/AccountMenu";
import CartButton from "@/components/cart/CartButton";
import SearchForm from "@/components/search/SearchForm";
import AccountMenuSkeleton from "@/components/skeleton/account/AccountMenuSkeleton";
import type { NavbarProps } from "@/types/navigation";
import { ACCOUNT_LINKS } from "@/utils/sampleData";
import CategoryMenu from "./CategoryMenu";
import MobileMenu, { MobileAccountLink } from "./MobileMenu";

const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan";

/* the cart link without its count, until the cart has loaded */
function CartIconFallback() {
  return (
    <Link
      href="/account/cart"
      aria-label="Cart"
      className={`relative flex items-center gap-2 rounded-lg px-2.5 py-2 text-[14px] font-medium transition-colors hover:text-cyan-deep sm:px-3 ${focusRing}`}
    >
      <svg {...iconProps}>
        <path d="M6 8h12l-1 12H7L6 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="hidden sm:inline">Cart</span>
      <span className="absolute right-0.5 top-0.5 grid size-4.5 place-items-center rounded-full bg-graphite/60 text-[11px] font-bold text-white sm:static">
        0
      </span>
    </Link>
  );
}

/* Phones (below md) get one row like a shopping app: ☰ menu, logo, account icon and cart,
   with the search box under it and the categories in the ☰ drawer.
   Tablets and computers keep the full bar with search, Contact, Sign in and the category bar.
   The category panels stay hidden while the search drop-down is open, so the two never overlap.
   Its buttons ignore that first click too, or it would shut the panel that hovering just opened. */
export default function Navbar({ menu, searchStarters }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-md has-data-search-panel:[&_:is(#category-panel,#category-more)]:invisible has-data-search-panel:[&_button[aria-controls^=category-]]:pointer-events-none">
      <div className="mx-auto flex max-w-360 items-center gap-2 px-4 py-2 sm:gap-6 md:py-4 sm:px-5 lg:gap-10 lg:px-10">
        <MobileMenu items={menu} />

        <Link
          href="/"
          aria-label="EMFARSIS home"
          className={`flex shrink-0 items-center gap-2.5 rounded-sm ${focusRing}`}
        >
          <Image
            src="/brand/emfarsis-wordmark.svg"
            alt="EMFARSIS"
            width={170}
            height={36}
            className="h-7 w-auto sm:h-8"
            priority
          />
        </Link>

        <SearchForm className="hidden flex-1 md:block" starters={searchStarters} />

        <nav aria-label="Account" className="ml-auto flex items-center gap-0.5 sm:gap-2 md:ml-0">
          <Link
            href="/contact"
            aria-label="Contact us"
            className={`hidden items-center gap-2 rounded-lg px-2.5 py-2 text-[15px] font-medium transition-colors hover:text-cyan-deep sm:px-3 md:flex ${focusRing}`}
          >
            <svg {...iconProps}>
              <path d="M4 5h16v11H8l-4 4V5Z" />
              <path d="M8 10h8M8 13h5" />
            </svg>
            <span className="hidden sm:inline">Contact</span>
          </Link>

          {/* each reads a query on its first render, so each waits behind its own small boundary */}
          {/* phones: a round account icon; the "Sign in" pill and account dropdown are for wider screens */}
          <div className="md:hidden">
            <Suspense fallback={<div className="size-11" />}>
              <MobileAccountLink />
            </Suspense>
          </div>
          <div className="hidden md:block">
            <Suspense fallback={<AccountMenuSkeleton />}>
              <AccountMenu links={ACCOUNT_LINKS} />
            </Suspense>
          </div>

          <Suspense fallback={<CartIconFallback />}>
            <CartButton />
          </Suspense>
        </nav>
      </div>

      <div className="px-4 pb-3 md:hidden">
        <SearchForm id="site-search-phone" starters={searchStarters} />
      </div>

      <CategoryMenu items={menu} />
    </header>
  );
}
