"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminPromotionsService, adminSettingsService, type ApiError } from "@/services";
import { adminKeys } from "@/queries/admin";
import { siteKeys } from "@/queries/site";
import type { AdminCollectionKeys, AdminCollectionWriter, CollectionPatch } from "@/types/queries";
import type { PromoPageInput, SettingKey, SiteSettings } from "@/types/services";
import type { PromoPage } from "@/types/site";

/*
  Writes for the admin content lists edited one item at a time (ready items, hero slides,
  promotions, training). docs/04 §5.7 and §6: the saved row goes into its detail cache; the list
  and the storefront content ["site"] are invalidated after every write. Switches and
  reordering change the list cache at once and put it back if the request fails.
*/
export function useCollectionWrites<T extends { id: string }, Input>(keys: AdminCollectionKeys, service: AdminCollectionWriter<T, Input>) {
  const queryClient = useQueryClient();

  const settle = () => Promise.all([queryClient.invalidateQueries({ queryKey: keys.list }), queryClient.invalidateQueries({ queryKey: siteKeys.content })]);

  /* swap the list cache for `next`, keeping the old one for a rollback */
  const optimistic = async (next: (list: T[]) => T[]) => {
    await queryClient.cancelQueries({ queryKey: keys.list });
    const previous = queryClient.getQueryData<T[]>(keys.list);
    if (previous) queryClient.setQueryData<T[]>(keys.list, next(previous));
    return { previous };
  };
  const rollback = (_err: ApiError, _vars: unknown, ctx?: { previous?: T[] }) => {
    if (ctx?.previous) queryClient.setQueryData(keys.list, ctx.previous);
  };
  const remember = (saved: T) => queryClient.setQueryData(keys.detail(saved.id), saved);

  const create = useMutation<T, ApiError, Input>({
    mutationFn: (input) => service.create(input),
    onSuccess: remember,
    onSettled: settle,
  });

  /* the editor's save button */
  const update = useMutation<T, ApiError, CollectionPatch<Input>>({
    mutationFn: ({ id, patch }) => service.update(id, patch),
    onSuccess: remember,
    onSettled: settle,
  });

  /* on/off switches on the tiles: the tile changes before the request returns */
  const toggle = useMutation<T, ApiError, CollectionPatch<Input>, { previous?: T[] }>({
    mutationFn: ({ id, patch }) => service.update(id, patch),
    onMutate: ({ id, patch }) => optimistic((list) => list.map((x) => (x.id === id ? ({ ...x, ...patch } as T) : x))),
    onError: rollback,
    onSuccess: remember,
    onSettled: settle,
  });

  /* every id once, in the new order */
  const reorder = useMutation<void, ApiError, string[], { previous?: T[] }>({
    mutationFn: async (ids) => {
      if (!service.reorder) throw new Error("This list can't be reordered.");
      await service.reorder(ids);
    },
    onMutate: (ids) =>
      optimistic((list) => {
        const byId = new Map(list.map((x) => [x.id, x]));
        return ids.map((id) => byId.get(id)).filter((x): x is T => !!x);
      }),
    onError: rollback,
    onSettled: settle,
  });

  const remove = useMutation<void, ApiError, string, { previous?: T[] }>({
    mutationFn: (id) => service.remove(id),
    onMutate: (id) => optimistic((list) => list.filter((x) => x.id !== id)),
    onError: rollback,
    onSuccess: (_void, id) => queryClient.removeQueries({ queryKey: keys.detail(id), exact: true }),
    onSettled: settle,
  });

  return { create, update, toggle, reorder, remove };
}

/* The /sale page title, introduction and end date (setting promo_page) */
export function useSavePromoPage() {
  const queryClient = useQueryClient();
  return useMutation<PromoPage, ApiError, PromoPageInput>({
    mutationFn: (page) => adminPromotionsService.savePage(page),
    onSuccess: (saved) => {
      queryClient.setQueryData(adminKeys.promotionsPage, saved);
      queryClient.setQueryData<SiteSettings>(adminKeys.settings, (all) => all && { ...all, promo_page: saved });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: siteKeys.content }),
  });
}

/* Save or reset one setting; the answer replaces that key in ["admin","settings"] */
export function useSettingWrites() {
  const queryClient = useQueryClient();
  const patch = <K extends SettingKey>(key: K, value: SiteSettings[K]) =>
    queryClient.setQueryData<SiteSettings>(adminKeys.settings, (all) => all && { ...all, [key]: value });
  const settle = () => queryClient.invalidateQueries({ queryKey: siteKeys.content });

  const save = useMutation<unknown, ApiError, { [K in SettingKey]: { key: K; value: SiteSettings[K] } }[SettingKey]>({
    mutationFn: ({ key, value }) => adminSettingsService.save(key, value as never),
    onSuccess: (saved, { key }) => patch(key, saved as never),
    onSettled: settle,
  });
  const reset = useMutation<unknown, ApiError, SettingKey>({
    mutationFn: (key) => adminSettingsService.reset(key),
    onSuccess: (value, key) => patch(key, value as never),
    onSettled: settle,
  });
  return { save, reset };
}
