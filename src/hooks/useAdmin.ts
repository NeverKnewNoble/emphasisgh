"use client";

import { useSyncExternalStore } from "react";
import type { VariationSet } from "@/types/admin";
import {
  getAdminSessionServerSnapshot,
  getAdminSessionSnapshot,
  subscribeAdminSession,
} from "@/utils/adminSession";
import { getAdminVariationsServerSnapshot, getAdminVariationsSnapshot, subscribeAdminVariations } from "@/utils/adminVariations";

/* Signed-in staff member; false when signed out, null while unknown (server render) */
export function useAdminSession() {
  return useSyncExternalStore(subscribeAdminSession, getAdminSessionSnapshot, getAdminSessionServerSnapshot);
}

/* Variations as staff last saved them in this browser, or the given sample list when they haven't changed any */
export function useAdminVariations(initial: VariationSet[]) {
  const saved = useSyncExternalStore(subscribeAdminVariations, getAdminVariationsSnapshot, getAdminVariationsServerSnapshot);
  return saved ?? initial;
}
