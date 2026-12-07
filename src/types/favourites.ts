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
