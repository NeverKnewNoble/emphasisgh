"use client";

import { useSyncExternalStore } from "react";
import { getSiteContentServerSnapshot, getSiteContentSnapshot, subscribeSiteContent, withDefaults } from "@/utils/siteContent";

const useSaved = () => useSyncExternalStore(subscribeSiteContent, getSiteContentSnapshot, getSiteContentServerSnapshot);

/* Storefront content with the admin's saved changes on top of the defaults.
   During the server render it is the defaults. */
export function useSiteContent() {
  return withDefaults(useSaved());
}

/* Same, but null until the browser has read the saved changes: admin editors wait for it
   so they never start from the defaults and save over real changes */
export function useLoadedSiteContent() {
  const saved = useSaved();
  return saved === null ? null : withDefaults(saved);
}
