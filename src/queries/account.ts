import { queryOptions } from "@tanstack/react-query";
import { accountService } from "@/services";

export const accountKeys = {
  all: ["account"] as const,
  orders: ["account", "orders"] as const,
  order: (number: string) => ["account", "orders", number] as const,
  designs: ["account", "designs"] as const,
};

export const accountQueries = {
  orders: (enabled = true) =>
    queryOptions({ queryKey: accountKeys.orders, queryFn: () => accountService.listOrders(), staleTime: 60_000, enabled }),
  order: (number: string) =>
    queryOptions({ queryKey: accountKeys.order(number), queryFn: () => accountService.getOrder(number), staleTime: 60_000 }),
  designs: (enabled = true) =>
    queryOptions({ queryKey: accountKeys.designs, queryFn: () => accountService.listDesigns(), staleTime: 5 * 60_000, enabled }),
};
