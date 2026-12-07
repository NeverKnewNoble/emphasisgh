"use client";

import { useSyncExternalStore } from "react";
import { getFavouritesServerSnapshot, getFavouritesSnapshot, subscribeFavourites } from "@/utils/favourites";

/* Saved favourites, or null while the page is still server-rendered / hydrating */
export function useFavourites() {
  return useSyncExternalStore(subscribeFavourites, getFavouritesSnapshot, getFavouritesServerSnapshot);
}
