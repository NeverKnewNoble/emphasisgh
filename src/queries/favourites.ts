import { queryOptions } from "@tanstack/react-query";
import { favouritesService } from "@/services";

/* Signed-in favourites. Guests keep favourite ids on the device. */
export const favouritesKeys = {
  all: ["favourites"] as const,
};

export const favouritesQueries = {
  list: (enabled = true) =>
    queryOptions({ queryKey: favouritesKeys.all, queryFn: () => favouritesService.list(), staleTime: 5 * 60_000, enabled }),
};
