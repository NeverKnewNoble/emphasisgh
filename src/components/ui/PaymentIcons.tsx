import type { ReactNode } from "react";
import type { PaymentBrand, PaymentIconsProps } from "@/types/payments";

/* The badges, drawn on a 48 × 30 white card in each brand's colours */
const BADGES: Record<PaymentBrand, { name: string; mark: ReactNode }> = {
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
    mark: (
      <>
        <rect x="4" y="5" width="40" height="20" rx="4" fill="#FFCC00" />
        <text x="24" y="19" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="10.5" fontWeight="800" fill="#1A1A1A">
          MoMo
        </text>
      </>
    ),
  },
  "telecel-cash": {
    name: "Telecel Cash",
    mark: (
      <>
        <text x="24" y="14" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="9" fontWeight="800" fill="#E30613">
          Telecel
        </text>
        <text x="24" y="23.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7.5" fontWeight="700" fill="#E30613">
          Cash
        </text>
      </>
    ),
  },
  "airteltigo-money": {
    name: "AirtelTigo Money",
    mark: (
      <>
        <text x="16" y="19.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="11" fontWeight="900" fill="#E40000">
          AT
        </text>
        <text x="32.5" y="14" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="6.5" fontWeight="700" fill="#00377B">
          Money
        </text>
        <rect x="26" y="17" width="13" height="2" rx="1" fill="#00377B" />
      </>
    ),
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
