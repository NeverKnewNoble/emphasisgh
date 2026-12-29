import type { ReactNode } from "react";
import type { PaymentBrand, PaymentIconsProps } from "@/types/payments";

/* The badges: a 48 × 30 card. A brand with a logo file (public/images/payments) shows that;
   the rest are drawn in the brand's colours. `fill` logos cover the card (their own background). */
const BADGES: Record<PaymentBrand, { name: string; mark?: ReactNode; logo?: { src: string; fill?: boolean } }> = {
  visa: {
    name: "Visa",
    mark: (
      <text x="24" y="19.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="13" fontWeight="900" fontStyle="italic" letterSpacing="0.3" fill="#1A1F71">
        VISA
      </text>
    ),
  },
  mastercard: {
    name: "Mastercard",
    mark: (
      <>
        <circle cx="19.5" cy="15" r="8" fill="#EB001B" />
        <circle cx="28.5" cy="15" r="8" fill="#F79E1B" />
        <path d="M24 8.4a8 8 0 0 1 0 13.2 8 8 0 0 1 0-13.2Z" fill="#FF5F00" />
      </>
    ),
  },
  "mtn-momo": {
    name: "MTN Mobile Money",
    logo: { src: "/images/payments/mtn-momo.png", fill: true },
  },
  "telecel-cash": {
    name: "Telecel Cash",
    logo: { src: "/images/payments/telecel.png" },
  },
  "airteltigo-money": {
    name: "AT Money (AirtelTigo)",
    logo: { src: "/images/payments/at-money.png", fill: true },
  },
};

const ALL: PaymentBrand[] = ["visa", "mastercard", "mtn-momo", "telecel-cash", "airteltigo-money"];

/* Card and mobile money marks for the ways customers can pay through Paystack in Ghana */
export default function PaymentIcons({ variant = "dark", showSecureNote = false, brands = ALL, className = "" }: PaymentIconsProps) {
  const dark = variant === "dark";
  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      <ul aria-label="We accept" className="flex flex-wrap items-center gap-2">
        {brands.map((b) => (
          <li key={b}>
            {BADGES[b].logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- a tiny fixed-size logo, no need for the image optimiser
              <img
                src={BADGES[b].logo.src}
                alt={BADGES[b].name}
                width={48}
                height={30}
                loading="lazy"
                className={`block h-7.5 w-12 rounded-[5px] bg-white ${BADGES[b].logo.fill ? "object-cover" : "object-contain p-1"} ${dark ? "" : "ring-1 ring-black/10"}`}
              />
            ) : (
              <svg
                role="img"
                aria-label={BADGES[b].name}
                width="48"
                height="30"
                viewBox="0 0 48 30"
                className={`block rounded-[5px] ${dark ? "" : "ring-1 ring-black/10"}`}
              >
                <rect width="48" height="30" rx="5" fill="#FFFFFF" />
                {BADGES[b].mark}
              </svg>
            )}
          </li>
        ))}
      </ul>
      {showSecureNote && (
        <p className={`flex items-center gap-1.5 text-[12px] tracking-[0.01em] ${dark ? "text-white/60" : "text-graphite"}`}>
          <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          Secure payments by Paystack
        </p>
      )}
    </div>
  );
}
