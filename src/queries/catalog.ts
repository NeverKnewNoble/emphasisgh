import { queryOptions } from "@tanstack/react-query";
import { catalogService } from "@/services";
import type { SearchParams } from "@/types/services";

const TEN_MIN = 10 * 60_000;

/* Public catalog reads. The storefront pages render these on the server;
   the contracts exist for client parts that need them (e.g. type-ahead search). */
export const catalogKeys = {
  all: ["catalog"] as const,
  menu: ["catalog", "menu"] as const,
  product: (category: string, item: string) => ["catalog", "product", category, item] as const,
  search: (params: SearchParams) => ["catalog", "search", params] as const,
  delivery: ["delivery"] as const,
};

export const catalogQueries = {
  menu: () => queryOptions({ queryKey: catalogKeys.menu, queryFn: () => catalogService.getMenu(), staleTime: TEN_MIN }),
  product: (category: string, item: string) =>
    queryOptions({
      queryKey: catalogKeys.product(category, item),
      queryFn: () => catalogService.getProduct(category, item),
      staleTime: TEN_MIN,
    }),
  search: (params: SearchParams) =>
    queryOptions({
      queryKey: catalogKeys.search(params),
      queryFn: ({ signal }) => catalogService.search(params, signal),
      enabled: params.q.trim().length > 1,
      staleTime: 60_000,
    }),
  delivery: () =>
    queryOptions({ queryKey: catalogKeys.delivery, queryFn: () => catalogService.getDeliveryOptions(), staleTime: TEN_MIN }),
};

export const readyKeys = {
  all: ["ready"] as const,
  list: (filter: { tag?: string; featured?: boolean } = {}) => ["ready", "list", filter] as const,
  item: (slug: string) => ["ready", "item", slug] as const,
};

export const readyQueries = {
  list: (filter: { tag?: string; featured?: boolean } = {}) =>
    queryOptions({ queryKey: readyKeys.list(filter), queryFn: () => catalogService.listReadyItems(filter), staleTime: TEN_MIN }),
  item: (slug: string) =>
    queryOptions({ queryKey: readyKeys.item(slug), queryFn: () => catalogService.getReadyItem(slug), staleTime: TEN_MIN }),
};
