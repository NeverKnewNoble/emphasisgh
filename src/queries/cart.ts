import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { cartService } from "@/services";
import type { CartLineInput } from "@/types/services";

/* ["cart"] is the signed-in server cart; ["cart","quote",lines] prices a device cart */
export const cartKeys = {
  all: ["cart"] as const,
  quote: (lines: CartLineInput[]) => ["cart", "quote", lines] as const,
};

export const cartQueries = {
  server: (enabled = true) =>
    queryOptions({ queryKey: cartKeys.all, queryFn: () => cartService.get(), staleTime: 30_000, enabled }),
  quote: (lines: CartLineInput[]) =>
    queryOptions({
      queryKey: cartKeys.quote(lines),
      queryFn: ({ signal }) => cartService.quote(lines, signal),
      enabled: lines.length > 0,
      staleTime: 30_000,
      placeholderData: keepPreviousData,
    }),
};
