"use client";

import { useSyncExternalStore } from "react";
import type { VariationSet } from "@/types/admin";
import { toAdminSession } from "@/utils/adminSession";
import { getAdminVariationsServerSnapshot, getAdminVariationsSnapshot, subscribeAdminVariations } from "@/utils/adminVariations";
import { useSession } from "./useSession";

/* Signed-in staff member or owner; null when signed out, signed in as a customer, or still loading.
   Use useSession().isPending to tell loading from signed out. */
export function useAdminSession() {
  return toAdminSession(useSession().user);
}

/* Variations as staff last saved them in this browser, or the given sample list when they haven't changed any */
export function useAdminVariations(initial: VariationSet[]) {
  const saved = useSyncExternalStore(subscribeAdminVariations, getAdminVariationsSnapshot, getAdminVariationsServerSnapshot);
  return saved ?? initial;
}
