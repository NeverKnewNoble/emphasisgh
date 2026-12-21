import type { ArtKind } from "@/types/art";
import type { ProductIconProps } from "@/types/site";

/* Simple line icons for product types, drawn in a 24 × 24 box with the current text colour.
   Used where a full product illustration would be too busy, e.g. over a header photo. */
const PATHS: Partial<Record<ArtKind, React.ReactNode>> = {
  tee: <path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0Z" />,
  cap: (
    <>
      <path d="M4 15a8 8 0 0 1 16 0Z" />
      <path d="M4 15h16l2 2H2Z" />
      <path d="M12 7V5" />
    </>
  ),
  tote: (
    <>
      <path d="M4 8h16l-1.5 13h-13Z" />
      <path d="M9 11V6a3 3 0 0 1 6 0v5" />
    </>
  ),
  cards: (
    <>
      <rect x="2.5" y="8" width="15" height="10" rx="1.5" />
      <path d="M7 5.5h13a1.5 1.5 0 0 1 1.5 1.5v8.5" />
      <path d="M5.5 12h5M5.5 14.5h7" />
    </>
  ),
  letterhead: (
    <>
      <path d="M6 2.5h9l4 4v15H6Z" />
      <path d="M9 7h4M9 11h7M9 14h7M9 17h5" />
    </>
  ),
  notepad: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="1.5" />
      <path d="M8 2.5v3M12 2.5v3M16 2.5v3M8 10h8M8 13.5h8M8 17h5" />
    </>
  ),
  flyers: (
    <>
      <path d="M8 2.5h11v15H8Z" />
      <path d="M5 6.5v15h11" />
      <path d="M11 6.5h5M11 9.5h5M11 12.5h3" />
    </>
  ),
  brochure: (
    <>
      <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Z" />
      <path d="M9 3v16M15 5v16" />
    </>
  ),
  booklet: (
    <>
      <path d="M12 6c-2-1.5-5-2-9-2v15c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2Z" />
      <path d="M12 6v15" />
    </>
  ),
  rollup: (
    <>
      <rect x="7" y="2.5" width="10" height="15" rx="1" />
      <path d="M5 20.5h14M8 17.5l-1 3M16 17.5l1 3M10 7h4M10 10h4" />
    </>
  ),
  banner: (
    <>
      <path d="M3 5h18v9H3Z" />
      <path d="M3 5 2 3M21 5l1-2M7 9.5h10" />
      <path d="M6 14v6M18 14v6" />
    </>
  ),
  sign: (
    <>
      <rect x="3" y="4" width="18" height="11" rx="1.5" />
      <path d="M12 15v6M8 21h8M7 9.5h10" />
    </>
  ),
  mug: (
    <>
      <path d="M4 6h12v11a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z" />
      <path d="M16 9h2a3 3 0 0 1 0 6h-2" />
    </>
  ),
  bottle: (
    <>
      <path d="M10 2.5h4v3h-4Z" />
      <path d="M9 5.5h6l1 3v12a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 20.5v-12Z" />
      <path d="M8 11h8" />
    </>
  ),
  frame: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <rect x="7.5" y="6.5" width="9" height="11" />
      <path d="m7.5 15.5 3-3 2.5 2.5 1.5-1.5 2 2" />
    </>
  ),
  pen: (
    <>
      <path d="m15 4 5 5L9 20H4v-5Z" />
      <path d="m13 6 5 5" />
    </>
  ),
  lanyard: (
    <>
      <path d="M8 2.5 12 11l4-8.5" />
      <rect x="7" y="11" width="10" height="10.5" rx="1.5" />
      <path d="M10 18h4" />
      <circle cx="12" cy="15" r="1.5" />
    </>
  ),
  umbrella: (
    <>
      <path d="M2.5 12a9.5 9.5 0 0 1 19 0Z" />
      <path d="M12 12v7a2 2 0 0 1-4 0M12 2.5V1" />
    </>
  ),
  stickers: (
    <>
      <path d="M20 12a8 8 0 1 1-8-8h1a7 7 0 0 0 7 7Z" />
      <path d="M13 4a7 7 0 0 0 7 7h-4a3 3 0 0 1-3-3Z" />
    </>
  ),
  "label-roll": (
    <>
      <circle cx="9" cy="12" r="6.5" />
      <circle cx="9" cy="12" r="2" />
      <path d="M15.5 12H22v4h-6.5" />
    </>
  ),
};

/* a printed sheet, for any product type without its own icon */
const FALLBACK = (
  <>
    <path d="M6 2.5h9l4 4v15H6Z" />
    <path d="M15 2.5v4h4" />
  </>
);

export const PRODUCT_ICON_LABELS: Partial<Record<ArtKind, string>> = {
  tee: "T-shirts",
  cap: "Caps",
  tote: "Bags",
  cards: "Business cards",
  letterhead: "Letterheads",
  notepad: "Notepads",
  flyers: "Flyers",
  brochure: "Brochures",
  booklet: "Booklets",
  rollup: "Roll-ups",
  banner: "Banners",
  sign: "Signs",
  mug: "Mugs",
  bottle: "Bottles",
  frame: "Photo frames",
  pen: "Pens",
  lanyard: "Lanyards",
  umbrella: "Umbrellas",
  stickers: "Stickers",
  "label-roll": "Labels",
};

export default function ProductIcon({ kind, size = 28, strokeWidth = 1.6, className = "" }: ProductIconProps) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {PATHS[kind] ?? FALLBACK}
    </svg>
  );
}
