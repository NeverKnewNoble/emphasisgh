"use client";

import { useFavourites } from "@/hooks/useFavourites";
import type { FavouriteButtonProps } from "@/types/favourites";
import { isFavourite, toggleFavourite } from "@/utils/favourites";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

export function Heart({ filled, size = 20 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}

/* Saves or removes a product from favourites. aria-pressed tells screen readers the state. */
export default function FavouriteButton({ item, variant = "icon", className = "" }: FavouriteButtonProps) {
  const items = useFavourites();
  const saved = isFavourite(items, item.id);

  if (variant === "full") {
    return (
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => toggleFavourite(item)}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-semibold transition-colors ${
          saved ? "border-orange/40 bg-orange/10 text-orange" : "border-line text-ink hover:border-ink"
        } ${focus} ${className}`}
      >
        <Heart filled={saved} size={18} />
        {saved ? "Saved to favourites" : "Save to favourites"}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${item.name} from favourites` : `Save ${item.name} to favourites`}
      onClick={() => toggleFavourite(item)}
      className={`grid size-10 place-items-center rounded-full bg-white shadow-[0_6px_18px_-8px_rgba(17,17,17,0.45)] transition-[color,transform] active:scale-90 motion-reduce:active:scale-100 ${
        saved ? "text-orange" : "text-ink hover:text-orange"
      } ${focus} ${className}`}
    >
      <Heart filled={saved} />
    </button>
  );
}
