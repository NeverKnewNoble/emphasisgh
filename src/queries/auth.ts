import { queryOptions } from "@tanstack/react-query";
import { authService } from "@/services";

/* The signed-in viewer (customer or staff). null when signed out. */
export const sessionKeys = {
  current: ["auth", "session"] as const,
};

export const sessionQueries = {
  current: () =>
    queryOptions({
      queryKey: sessionKeys.current,
      queryFn: ({ signal }) => authService.getSession(signal),
      staleTime: 5 * 60_000,
      retry: false,
    }),
};
