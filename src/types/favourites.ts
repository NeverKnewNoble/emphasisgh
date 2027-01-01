import type { ArtKind } from "./art";

/* A product saved to favourites, with enough detail to show it without a lookup */
export interface FavouriteItem {
  /* "category/item" */
  id: string;
  href: string;
  name: string;
  categoryName: string;
  art: ArtKind;
  color?: string;
  /* main uploaded photo; the drawing shows without one, or when it no longer loads */
  image?: string;
  /* starting price per unit */
  price: number;
}

export interface FavouriteButtonProps {
  item: FavouriteItem;
  /* "icon": round button laid over a product card; "full": labelled button on the product page */
  variant?: "icon" | "full";
  className?: string;
}

export interface FavouriteCardProps {
  item: FavouriteItem;
}

export interface HeartProps {
  filled: boolean;
  size?: number;
}

/* useFavouriteActions(): the account's favourites when signed in, this device's otherwise */
export interface UseFavouriteActionsResult {
  /* resolves true when the item is now saved, false when it was removed; throws an ApiError when the server refuses */
  toggle: (item: FavouriteItem) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
}
