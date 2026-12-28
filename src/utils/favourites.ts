import type { FavouriteItem } from "@/types/favourites";
import { createLocalStore } from "./localStore";

/* Guest favourites saved on this device. Signed-in favourites live on the account (useFavourites);
   these are moved there by the sign-in merge. */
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

/* for the sign-in merge: the device ids to send, then forget them */
export const deviceFavouriteIds = () => store.get().map((i) => i.id);
export const clearDeviceFavourites = () => store.set([]);
export const clearFavourites = clearDeviceFavourites;
