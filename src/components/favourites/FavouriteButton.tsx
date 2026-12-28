"use client";

import { usePathname, useRouter } from "next/navigation";
import { useFavourites, useFavouriteActions } from "@/hooks/useFavourites";
import { isApiError } from "@/services";
import type { FavouriteButtonProps, HeartProps } from "@/types/favourites";
import { isFavourite } from "@/utils/favourites";
import { notify } from "@/utils/toast";

const FAVOURITES = "/account/favourites";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

export function Heart({ filled, size = 20 }: HeartProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}

/* Saves or removes a product from favourites. aria-pressed tells screen readers the state. */
export default function FavouriteButton({ item, variant = "icon", className = "" }: FavouriteButtonProps) {
  const items = useFavourites();
  const { toggle } = useFavouriteActions();
  const router = useRouter();
  const onFavourites = usePathname() === FAVOURITES;
  const saved = isFavourite(items, item.id);

  /* the heart, with its toast: "View" after saving (not needed on the favourites page), "Undo" after removing */
  const onToggle = async (undoing = false) => {
    /* undo is only offered after a removal, so it always saves again */
    const saving = undoing || !saved;
    try {
      const nowSaved = await toggle(item);
      if (undoing) return;
      if (nowSaved)
        notify.success("Saved to favourites", {
          description: item.name,
          action: onFavourites ? undefined : { label: "View", onClick: () => router.push(FAVOURITES) },
        });
      else notify.success("Removed from favourites", { description: item.name, undo: () => void onToggle(true) });
    } catch (err) {
      notify.error(err, {
        title: saving ? "Couldn’t save to favourites" : "Couldn’t remove from favourites",
        retry: isApiError(err) && err.retryable ? () => void onToggle(undoing) : undefined,
      });
    }
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => void onToggle()}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[15px] font-semibold transition-colors ${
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
      onClick={() => void onToggle()}
      className={`grid size-10 place-items-center rounded-full bg-white shadow-[0_6px_18px_-8px_rgba(17,17,17,0.45)] transition-[color,transform] active:scale-90 motion-reduce:active:scale-100 ${
        saved ? "text-orange" : "text-ink hover:text-orange"
      } ${focus} ${className}`}
    >
      <Heart filled={saved} />
    </button>
  );
}
