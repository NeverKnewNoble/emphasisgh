"use client";

import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { siteQueries } from "@/queries/site";
import { withDefaults } from "@/utils/siteContent";

/* The shop layout hydrates ["site"] from the cached server read, so this never fetches on a shop page.
   "static": never stale, so the first render reads no clock (cacheComponents prerenders Client
   Components too) and nothing refetches it in the browser; the next server render replaces it. */
const content = () => ({ ...siteQueries.content(), staleTime: "static" as const });

/* Storefront content (slides, contact, socials, deals, promo page, training, ready items)
   with the defaults filling any part the server left empty */
export function useSiteContent() {
  return withDefaults(useSuspenseQuery(content()).data);
}

/* Same, but null until the content has loaded: pages outside the shop layout (no hydrated data)
   render a skeleton instead of suspending */
export function useLoadedSiteContent() {
  const { data } = useQuery(content());
  return data === undefined ? null : withDefaults(data);
}
