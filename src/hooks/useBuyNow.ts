"use client";

import { useSyncExternalStore } from "react";
import { getBuyNowServerSnapshot, getBuyNowSnapshot, subscribeBuyNow } from "@/utils/buyNow";

/* The "Order now" item, or null while the page is still server-rendered / hydrating */
export function useBuyNow() {
  return useSyncExternalStore(subscribeBuyNow, getBuyNowSnapshot, getBuyNowServerSnapshot);
}
