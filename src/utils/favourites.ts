import type { FavouriteItem } from "@/types/favourites";
import { createLocalStore } from "./localStore";

/* Favourites saved on this device. Move to the account once sign-in is connected. */
const store = createLocalStore<FavouriteItem[]>("emfarsis-favourites", []);

export const subscribeFavourites = store.subscribe;
export const getFavouritesSnapshot = store.get;
export const getFavouritesServerSnapshot = store.getServer;

export const isFavourite = (items: FavouriteItem[] | null, id: string) => !!items?.some((i) => i.id === id);

export function toggleFavourite(item: FavouriteItem) {
  const items = store.get();
  store.set(isFavourite(items, item.id) ? items.filter((i) => i.id !== item.id) : [item, ...items]);
}

export function removeFavourite(id: string) {
  store.set(store.get().filter((i) => i.id !== id));
}
