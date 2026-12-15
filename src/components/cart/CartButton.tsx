"use client";

import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { cartCount } from "@/utils/cart";

/* Navbar cart link with a live item count */
export default function CartButton() {
  const lines = useCart();
  const count = lines ? cartCount(lines) : 0;

  return (
    <Link
      href="/account/cart"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="relative flex items-center gap-2 rounded-lg px-2.5 py-2 text-[15px] sm:px-3 font-medium transition-colors hover:text-cyan-deep outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 8h12l-1 12H7L6 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="hidden sm:inline">Cart</span>
      <span
        className={`absolute right-0.5 top-0.5 grid size-4.5 place-items-center rounded-full text-[11px] font-bold text-white sm:static ${
          count ? "bg-orange" : "bg-graphite/60"
        }`}
      >
        {count}
      </span>
    </Link>
  );
}
