import { queryOptions } from "@tanstack/react-query";
import { catalogService } from "@/services";

/* Site content: slides, contact, socials, deals, promo page, training, ready items.
   Hydrated in the shop layout (tags site + ready). "static" means invalidateQueries will not refetch it;
   use resetQueries(siteKeys.content) when a browser copy must refresh at once. */
export const siteKeys = {
  content: ["site"] as const,
};

export const siteQueries = {
  content: () =>
    queryOptions({
      queryKey: siteKeys.content,
      queryFn: () => catalogService.getSiteContent(),
      staleTime: "static", // never refetched in the browser; reading Infinity touches the clock during prerender
    }),
};
