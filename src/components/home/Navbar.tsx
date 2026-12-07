import Image from "next/image";
import Link from "next/link";
import AccountMenu from "@/components/account/AccountMenu";
import CartButton from "@/components/cart/CartButton";
import type { SearchFormProps } from "@/types/navigation";
import { ACCOUNT_LINKS, CONTACT, NAV_CATEGORIES } from "@/utils/sampleData";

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

function SearchForm({ className = "" }: SearchFormProps) {
  return (
    <form role="search" action="/search" className={className}>
      <label htmlFor="site-search" className="sr-only">
        Search products and services
      </label>
      <div className="group relative flex items-center rounded-full border border-line bg-paper transition-colors focus-within:border-ink focus-within:bg-white">
        <input
          id="site-search"
          name="q"
          type="search"
          placeholder="Search business cards, banners, T-shirts…"
          className="h-12 w-full rounded-full bg-transparent pl-5 pr-14 text-[15px] text-ink placeholder:text-graphite/80 outline-none"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-1.5 grid size-9 place-items-center rounded-full bg-ink text-white transition-colors hover:bg-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
        >
          <svg {...iconProps} width={18} height={18} strokeWidth={2}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </div>
    </form>
  );
}

const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-360 items-center gap-6 px-5 py-4 lg:gap-10 lg:px-10">
        <Link
          href="/"
          aria-label="EMFARSIS home"
          className={`flex shrink-0 items-center gap-2.5 rounded-sm ${focusRing}`}
        >
          <Image
            src="/brand/emfarsis-mark.svg"
            alt=""
            width={64}
            height={30}
            className="h-7 w-auto sm:h-8"
            priority
          />
          <Image
            src="/brand/emfarsis-wordmark.svg"
            alt="EMFARSIS"
            width={132}
            height={28}
            className="h-4.5 w-auto sm:h-5"
            priority
          />
        </Link>

        <SearchForm className="hidden flex-1 md:block" />

        <nav aria-label="Account" className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
          <a
            href={CONTACT.phoneHref}
            className={`hidden items-center gap-3 rounded-lg px-3 py-2 xl:flex ${focusRing}`}
          >
            <svg {...iconProps}>
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
            </svg>
            <span className="flex flex-col leading-tight">
              <span className="text-[13px] text-graphite">Call or WhatsApp</span>
              <span className="text-[14px] font-semibold">{CONTACT.phone}</span>
            </span>
          </a>

          <AccountMenu links={ACCOUNT_LINKS} />

          <CartButton />
        </nav>
      </div>

      <div className="px-5 pb-3 md:hidden">
        <SearchForm />
      </div>

      <nav aria-label="Product categories" className="border-t border-line">
        <ul className="no-scrollbar mx-auto flex max-w-360 gap-1 overflow-x-auto px-3 lg:justify-between lg:px-8">
          {NAV_CATEGORIES.map((cat) => (
            <li key={cat.href} className="shrink-0">
              <Link
                href={cat.href}
                className={`relative block px-3 py-3.5 text-[14px] xl:px-2.5 xl:text-[13.5px] whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:transition-transform hover:after:scale-x-100 focus-visible:after:scale-x-100 outline-none ${
                  cat.href === "/shop"
                    ? "font-semibold text-orange after:bg-orange"
                    : "text-ink/80 hover:text-ink after:bg-cyan"
                }`}
              >
                {cat.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
