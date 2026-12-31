import { keepPreviousData, queryOptions, type QueryClient } from "@tanstack/react-query";
import {
  adminCategoriesService,
  adminDashboardService,
  adminHeroSlidesService,
  adminMessagesService,
  adminOrdersService,
  adminProductsService,
  adminPromoCodesService,
  adminPromotionsService,
  adminReadyItemsService,
  adminReadySectionsService,
  adminSettingsService,
  adminStaffService,
  adminTrainingService,
  adminVariationsService,
} from "@/services";
import type { AdminCollectionSource } from "@/types/queries";
import type { AdminOrderFilter, AdminProductFilter, MessageFilter, TrainingApplicationFilter } from "@/types/services";

const FIVE_MIN = 5 * 60_000;

/* Every admin key starts with "admin", so invalidating ["admin", area] clears that area's lists and details */
export const adminKeys = {
  all: ["admin"] as const,
  dashboard: ["admin", "dashboard"] as const,
  orders: {
    all: ["admin", "orders"] as const,
    lists: ["admin", "orders", "list"] as const,
    list: (filter: AdminOrderFilter = {}) => ["admin", "orders", "list", filter] as const,
    detail: (number: string) => ["admin", "orders", "detail", number] as const,
  },
  products: {
    all: ["admin", "products"] as const,
    lists: ["admin", "products", "list"] as const,
    list: (filter: AdminProductFilter = {}) => ["admin", "products", "list", filter] as const,
    details: ["admin", "products", "detail"] as const,
    detail: (code: string) => ["admin", "products", "detail", code] as const,
  },
  categories: ["admin", "categories"] as const,
  variations: {
    all: ["admin", "variations"] as const,
    list: ["admin", "variations", "list"] as const,
    detail: (id: string) => ["admin", "variations", "detail", id] as const,
  },
  promotionsPage: ["admin", "promotions", "page"] as const,
  settings: ["admin", "settings"] as const,
  promoCodes: ["admin", "promo-codes"] as const,
  messages: (filter: MessageFilter = {}) => ["admin", "messages", filter] as const,
  applications: (filter: TrainingApplicationFilter = {}) => ["admin", "training", "applications", filter] as const,
  staff: ["admin", "staff"] as const,
  delivery: ["admin", "delivery"] as const,
};

/*
  Lists edited one item at a time (ready items, hero slides, promotions, training).
  detail(id, client) starts from the item already in the list cache, so an editor opened from the list shows at once.
*/
function collection<T extends { id: string }>(name: string, service: AdminCollectionSource<T>) {
  const keys = {
    all: ["admin", name] as const,
    list: ["admin", name, "list"] as const,
    detail: (id: string) => ["admin", name, "detail", id] as const,
  };
  return {
    keys,
    list: () => queryOptions({ queryKey: keys.list, queryFn: () => service.list(), staleTime: FIVE_MIN }),
    detail: (id: string, client?: QueryClient) =>
      queryOptions({
        queryKey: keys.detail(id),
        queryFn: () => service.get(id),
        staleTime: FIVE_MIN,
        initialData: () => client?.getQueryData<T[]>(keys.list)?.find((x) => x.id === id),
        initialDataUpdatedAt: () => client?.getQueryState(keys.list)?.dataUpdatedAt,
      }),
  };
}

export const readyItemsCollection = collection("ready-items", adminReadyItemsService);
export const readySectionsCollection = collection("ready-sections", adminReadySectionsService);
export const heroSlidesCollection = collection("hero-slides", adminHeroSlidesService);
export const promotionsCollection = collection("promotions", adminPromotionsService);
export const trainingCollection = collection("training", adminTrainingService);

export const adminQueries = {
  dashboard: () =>
    queryOptions({
      queryKey: adminKeys.dashboard,
      queryFn: () => adminDashboardService.getSummary(),
      staleTime: 30_000,
      refetchOnWindowFocus: true,
    }),
  orders: {
    list: (filter: AdminOrderFilter = {}) =>
      queryOptions({
        queryKey: adminKeys.orders.list(filter),
        queryFn: () => adminOrdersService.list(filter),
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        placeholderData: keepPreviousData,
      }),
    detail: (number: string) =>
      queryOptions({
        queryKey: adminKeys.orders.detail(number),
        queryFn: () => adminOrdersService.get(number),
        staleTime: 30_000,
        refetchOnWindowFocus: true,
      }),
  },
  products: {
    list: (filter: AdminProductFilter = {}) =>
      queryOptions({
        queryKey: adminKeys.products.list(filter),
        queryFn: () => adminProductsService.list(filter),
        staleTime: 60_000,
        placeholderData: keepPreviousData,
      }),
    detail: (code: string) =>
      queryOptions({ queryKey: adminKeys.products.detail(code), queryFn: () => adminProductsService.get(code), staleTime: 60_000 }),
  },
  categories: () =>
    queryOptions({ queryKey: adminKeys.categories, queryFn: () => adminCategoriesService.list(), staleTime: FIVE_MIN }),
  variations: {
    list: () =>
      queryOptions({ queryKey: adminKeys.variations.list, queryFn: () => adminVariationsService.list(), staleTime: FIVE_MIN }),
    detail: (id: string) =>
      queryOptions({ queryKey: adminKeys.variations.detail(id), queryFn: () => adminVariationsService.get(id), staleTime: FIVE_MIN }),
  },
  promotionsPage: () =>
    queryOptions({ queryKey: adminKeys.promotionsPage, queryFn: () => adminPromotionsService.getPage(), staleTime: FIVE_MIN }),
  settings: () =>
    queryOptions({ queryKey: adminKeys.settings, queryFn: () => adminSettingsService.getAll(), staleTime: FIVE_MIN }),
  promoCodes: () =>
    queryOptions({ queryKey: adminKeys.promoCodes, queryFn: () => adminPromoCodesService.list(), staleTime: FIVE_MIN }),
  messages: (filter: MessageFilter = {}) =>
    queryOptions({ queryKey: adminKeys.messages(filter), queryFn: () => adminMessagesService.list(filter), staleTime: 60_000 }),
  applications: (filter: TrainingApplicationFilter = {}) =>
    queryOptions({
      queryKey: adminKeys.applications(filter),
      queryFn: () => adminTrainingService.listApplications(filter),
      staleTime: 60_000,
    }),
  staff: () => queryOptions({ queryKey: adminKeys.staff, queryFn: () => adminStaffService.list(), staleTime: FIVE_MIN }),
  delivery: () =>
    queryOptions({ queryKey: adminKeys.delivery, queryFn: () => adminSettingsService.listDeliveryOptions(), staleTime: FIVE_MIN }),
};
