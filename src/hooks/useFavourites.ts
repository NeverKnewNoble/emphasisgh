"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { useSession } from "@/hooks/useSession";
import { favouritesKeys, favouritesQueries } from "@/queries/favourites";
import { favouritesService, type ApiError } from "@/services";
import type { FavouriteItem, UseFavouriteActionsResult } from "@/types/favourites";
import { getFavouritesServerSnapshot, getFavouritesSnapshot, isFavourite, removeFavourite, subscribeFavourites, toggleFavourite } from "@/utils/favourites";

const useDeviceFavourites = () => useSyncExternalStore(subscribeFavourites, getFavouritesSnapshot, getFavouritesServerSnapshot);

/* Saved favourites: the account's when signed in, this device's otherwise. null while still unknown. */
export function useFavourites(): FavouriteItem[] | null {
  const { user, isPending } = useSession();
  const device = useDeviceFavourites();
  const server = useQuery(favouritesQueries.list(!!user));
  if (isPending) return null;
  if (user) return server.data ?? (server.error ? [] : null);
  return device;
}

type Snapshot = { previous?: FavouriteItem[] };

/* Heart and "Remove": optimistic on ["favourites"] when signed in, rolled back if the server refuses */
export function useFavouriteActions(): UseFavouriteActionsResult {
  const signedIn = !!useSession().user;
  const qc = useQueryClient();

  const snapshot = async (change: (items: FavouriteItem[]) => FavouriteItem[]): Promise<Snapshot> => {
    await qc.cancelQueries({ queryKey: favouritesKeys.all });
    const previous = qc.getQueryData<FavouriteItem[]>(favouritesKeys.all);
    qc.setQueryData<FavouriteItem[]>(favouritesKeys.all, (items) => change(items ?? []));
    return { previous };
  };
  const rollback = (_e: ApiError, _v: unknown, ctx?: Snapshot) => {
    if (ctx?.previous) qc.setQueryData(favouritesKeys.all, ctx.previous);
  };

  const add = useMutation<FavouriteItem, ApiError, FavouriteItem, Snapshot>({
    mutationFn: (item) => favouritesService.add(item.id),
    onMutate: (item) => snapshot((items) => [item, ...items.filter((i) => i.id !== item.id)]),
    onError: rollback,
    /* the server's copy has the current price */
    onSuccess: (saved, item) =>
      qc.setQueryData<FavouriteItem[]>(favouritesKeys.all, (items) => items?.map((i) => (i.id === item.id ? saved : i))),
  });

  const remove = useMutation<void, ApiError, string, Snapshot>({
    mutationFn: (id) => favouritesService.remove(id),
    onMutate: (id) => snapshot((items) => items.filter((i) => i.id !== id)),
    onError: rollback,
  });

  return {
    toggle: async (item) => {
      if (!signedIn) {
        const saving = !isFavourite(getFavouritesSnapshot(), item.id);
        toggleFavourite(item);
        return saving;
      }
      if (isFavourite(qc.getQueryData<FavouriteItem[]>(favouritesKeys.all) ?? null, item.id)) {
        await remove.mutateAsync(item.id);
        return false;
      }
      await add.mutateAsync(item);
      return true;
    },
    remove: async (id) => {
      if (!signedIn) return removeFavourite(id);
      await remove.mutateAsync(id);
    },
  };
}
