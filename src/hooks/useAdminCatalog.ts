"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  adminCategoriesService,
  adminProductsService,
  adminSettingsService,
  adminVariationsService,
  type AdminCategoryDetail,
  type AdminProductDetail,
  type AdminProductEditorData,
  type AdminVariationSet,
  type ApiError,
  type BulkAction,
  type CategoryInput,
  type Paged,
  type ProductInput,
  type VariationInput,
} from "@/services";
import { adminKeys } from "@/queries/admin";
import { catalogKeys } from "@/queries/catalog";
import { siteKeys } from "@/queries/site";
import type { AdminProduct, PublishState } from "@/types/admin";
import type { SiteSettings } from "@/types/services";
import type { PhotoDefaults } from "@/types/site";
import { moveItem } from "@/utils/adminCategories";

/* Product, category and variation writes, with the cache updates listed in docs/04 §6. */

const refreshProducts = (client: QueryClient) => {
  void client.invalidateQueries({ queryKey: adminKeys.products.lists });
  void client.invalidateQueries({ queryKey: adminKeys.dashboard });
  void client.invalidateQueries({ queryKey: catalogKeys.all });
};

/* put a saved product into its editor's cache entry, keeping the select options already there */
const writeDetail = (client: QueryClient, saved: AdminProductDetail, fallback?: Omit<AdminProductEditorData, "product">) =>
  client.setQueryData<AdminProductEditorData>(adminKeys.products.detail(saved.id), (old) =>
    old ? { ...old, product: saved } : fallback ? { ...fallback, product: saved } : undefined,
  );

export function useProductMutations() {
  const client = useQueryClient();

  const create = useMutation<AdminProductDetail, ApiError, { input: ProductInput; options: Omit<AdminProductEditorData, "product"> }>({
    mutationFn: ({ input }) => adminProductsService.create(input),
    onSuccess: (saved, { options }) => {
      writeDetail(client, saved, options);
      refreshProducts(client);
    },
  });

  const update = useMutation<AdminProductDetail, ApiError, { code: string; patch: Partial<ProductInput> }>({
    mutationFn: ({ code, patch }) => adminProductsService.update(code, patch),
    onSuccess: (saved) => {
      writeDetail(client, saved);
      refreshProducts(client);
    },
  });

  /* the list's Live/Draft switch: flips at once, put back if the save fails */
  const setStatus = useMutation<AdminProductDetail, ApiError, { code: string; status: PublishState }, { saved: [readonly unknown[], Paged<AdminProduct> | undefined][] }>({
    mutationFn: ({ code, status }) => adminProductsService.update(code, { status }),
    onMutate: async ({ code, status }) => {
      await client.cancelQueries({ queryKey: adminKeys.products.lists });
      const saved = client.getQueriesData<Paged<AdminProduct>>({ queryKey: adminKeys.products.lists });
      client.setQueriesData<Paged<AdminProduct>>({ queryKey: adminKeys.products.lists }, (old) =>
        old ? { ...old, data: old.data.map((p) => (p.id === code ? { ...p, status } : p)) } : old,
      );
      return { saved };
    },
    onError: (_err, _vars, ctx) => ctx?.saved.forEach(([key, data]) => client.setQueryData(key, data)),
    onSuccess: (saved) => writeDetail(client, saved),
    onSettled: () => refreshProducts(client),
  });

  const remove = useMutation<void, ApiError, string>({
    mutationFn: (code) => adminProductsService.remove(code),
    onSuccess: (_v, code) => {
      client.removeQueries({ queryKey: adminKeys.products.detail(code) });
      void client.invalidateQueries({ queryKey: adminKeys.products.all });
      void client.invalidateQueries({ queryKey: adminKeys.dashboard });
      void client.invalidateQueries({ queryKey: adminKeys.categories });
      void client.invalidateQueries({ queryKey: adminKeys.variations.all });
      void client.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });

  const bulk = useMutation<{ changed: number }, ApiError, { action: BulkAction; codes: string[] }>({
    mutationFn: ({ action, codes }) => adminProductsService.bulk(action, codes),
    onSettled: (_r, _e, { action }) => {
      void client.invalidateQueries({ queryKey: adminKeys.products.all });
      void client.invalidateQueries({ queryKey: adminKeys.dashboard });
      void client.invalidateQueries({ queryKey: catalogKeys.all });
      if (action === "delete") {
        void client.invalidateQueries({ queryKey: adminKeys.categories });
        void client.invalidateQueries({ queryKey: adminKeys.variations.all });
      }
    },
  });

  return { create, update, setStatus, remove, bulk };
}

export function useCategoryMutations() {
  const client = useQueryClient();
  const key = adminKeys.categories;
  const refresh = () => {
    void client.invalidateQueries({ queryKey: key });
    void client.invalidateQueries({ queryKey: adminKeys.products.all });
    void client.invalidateQueries({ queryKey: catalogKeys.all });
  };
  const patchList = (fn: (list: AdminCategoryDetail[]) => AdminCategoryDetail[]) =>
    client.setQueryData<AdminCategoryDetail[]>(key, (old) => (old ? fn(old) : old));
  const snapshot = async () => {
    await client.cancelQueries({ queryKey: key });
    return { previous: client.getQueryData<AdminCategoryDetail[]>(key) };
  };
  const rollback = (_e: unknown, _v: unknown, ctx?: { previous?: AdminCategoryDetail[] }) => {
    if (ctx?.previous) client.setQueryData(key, ctx.previous);
  };

  const create = useMutation<AdminCategoryDetail, ApiError, CategoryInput>({
    mutationFn: (input) => adminCategoriesService.create(input),
    onSuccess: (saved) => patchList((list) => [...list, saved]),
    onSettled: refresh,
  });

  const update = useMutation<AdminCategoryDetail, ApiError, { slug: string; patch: Partial<CategoryInput> }>({
    mutationFn: ({ slug, patch }) => adminCategoriesService.update(slug, patch),
    onSuccess: (saved, { slug }) => patchList((list) => list.map((c) => (c.slug === slug ? saved : c))),
    onSettled: refresh,
  });

  /* the Shown/Hidden switch */
  const setVisible = useMutation<AdminCategoryDetail, ApiError, { slug: string; visible: boolean }, { previous?: AdminCategoryDetail[] }>({
    mutationFn: ({ slug, visible }) => adminCategoriesService.update(slug, { visible }),
    onMutate: async ({ slug, visible }) => {
      const ctx = await snapshot();
      patchList((list) => list.map((c) => (c.slug === slug ? { ...c, visible } : c)));
      return ctx;
    },
    onError: rollback,
    onSettled: refresh,
  });

  /* up/down arrows: the new order shows at once */
  const reorder = useMutation<void, ApiError, { from: number; to: number }, { previous?: AdminCategoryDetail[] }>({
    /* onMutate runs first and has already moved it in the cache, so the cached order is the one to save */
    mutationFn: () => adminCategoriesService.reorder((client.getQueryData<AdminCategoryDetail[]>(key) ?? []).map((c) => c.slug)),
    onMutate: async ({ from, to }) => {
      const ctx = await snapshot();
      patchList((list) => moveItem(list, from, to));
      return ctx;
    },
    onError: rollback,
    onSettled: refresh,
  });

  const remove = useMutation<void, ApiError, { slug: string; moveProductsTo?: string }>({
    mutationFn: ({ slug, moveProductsTo }) => adminCategoriesService.remove(slug, moveProductsTo),
    onSuccess: (_v, { slug }) => patchList((list) => list.filter((c) => c.slug !== slug)),
    onSettled: refresh,
  });

  return { create, update, setVisible, reorder, remove };
}

export function useVariationMutations() {
  const client = useQueryClient();
  const refresh = () => {
    void client.invalidateQueries({ queryKey: adminKeys.variations.all });
    void client.invalidateQueries({ queryKey: adminKeys.products.details });
    void client.invalidateQueries({ queryKey: catalogKeys.all });
  };

  const create = useMutation<AdminVariationSet, ApiError, VariationInput>({
    mutationFn: (input) => adminVariationsService.create(input),
    onSuccess: refresh,
  });
  const update = useMutation<AdminVariationSet, ApiError, { id: string; patch: Partial<VariationInput> }>({
    mutationFn: ({ id, patch }) => adminVariationsService.update(id, patch),
    onSuccess: (saved, { id }) => {
      client.setQueryData<AdminVariationSet[]>(adminKeys.variations.list, (old) => old?.map((v) => (v.id === id ? saved : v)));
      refresh();
    },
  });
  const remove = useMutation<void, ApiError, string>({
    mutationFn: (id) => adminVariationsService.remove(id),
    onSuccess: (_v, id) => {
      client.setQueryData<AdminVariationSet[]>(adminKeys.variations.list, (old) => old?.filter((v) => v.id !== id));
      client.removeQueries({ queryKey: adminKeys.variations.detail(id) });
      refresh();
    },
  });

  return { create, update, remove };
}

/* the shop-wide product photo size (setting photo_defaults), changed from the product editor */
export function useSavePhotoDefaults() {
  const client = useQueryClient();
  return useMutation<PhotoDefaults, ApiError, PhotoDefaults, { previous?: SiteSettings }>({
    mutationFn: (value) => adminSettingsService.save("photo_defaults", value),
    onMutate: async (value) => {
      await client.cancelQueries({ queryKey: adminKeys.settings });
      const previous = client.getQueryData<SiteSettings>(adminKeys.settings);
      if (previous) client.setQueryData<SiteSettings>(adminKeys.settings, { ...previous, photo_defaults: value });
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) client.setQueryData(adminKeys.settings, ctx.previous);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: adminKeys.settings });
      void client.invalidateQueries({ queryKey: siteKeys.content });
    },
  });
}
