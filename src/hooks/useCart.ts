"use client";

import { useSyncExternalStore } from "react";
import { getCartServerSnapshot, getCartSnapshot, subscribeCart } from "@/utils/cart";

/* The cart lines, or null while the page is still server-rendered / hydrating */
export function useCart() {
  return useSyncExternalStore(subscribeCart, getCartSnapshot, getCartServerSnapshot);
}
