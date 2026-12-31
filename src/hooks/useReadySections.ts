"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCollectionWrites, useSettingWrites } from "@/hooks/useAdminContent";
import { readyItemsCollection, readySectionsCollection } from "@/queries/admin";
import { adminReadySectionsService, type ApiError } from "@/services";
import type { ShopPageInput } from "@/types/services";
import type { ShopPage } from "@/types/site";

/*
  Writes for the Shop page sections (tiles). Same as the other admin lists, and a deleted
  section also refreshes the products for sale, whose sectionId the database cleared.
*/
export function useReadySectionWrites() {
  const queryClient = useQueryClient();
  const writes = useCollectionWrites(readySectionsCollection.keys, adminReadySectionsService);
  const remove = {
    ...writes.remove,
    mutate: (id: string, options?: Parameters<typeof writes.remove.mutate>[1]) =>
      writes.remove.mutate(id, {
        ...options,
        onSuccess: (...args) => {
          void queryClient.invalidateQueries({ queryKey: readyItemsCollection.keys.all });
          options?.onSuccess?.(...args);
        },
      }),
  };
  return { ...writes, remove };
}

/* The Shop page banner (setting shop_page): picture, heading and introduction */
export function useSaveShopPage() {
  const { save } = useSettingWrites();
  return useMutation<ShopPage, ApiError, ShopPageInput>({
    mutationFn: async (page) => (await save.mutateAsync({ key: "shop_page", value: page as ShopPage })) as ShopPage,
  });
}
