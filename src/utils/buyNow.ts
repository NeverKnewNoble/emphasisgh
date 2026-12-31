import type { CartLine } from "@/types/cart";
import { createLocalStore } from "./localStore";

/* The single item chosen with "Order now". It skips the cart: checkout reads it instead,
   so anything already in the cart is left alone. Wrapped in an object so "nothing chosen"
   ({ line: null }) differs from "not read yet" (the server snapshot, null). */
const store = createLocalStore<{ line: CartLine | null; lines?: CartLine[] }>("emfarsis-buy-now", { line: null });

export const subscribeBuyNow = store.subscribe;
export const getBuyNowSnapshot = store.get;
export const getBuyNowServerSnapshot = store.getServer;

export const setBuyNow = (line: CartLine | null) => store.set({ line });

/* "Order now" with several lines at once (a Shop product in several sizes: one line per size) */
export const setBuyNowLines = (lines: CartLine[]) => store.set({ line: lines[0] ?? null, lines });

/* the "Order now" lines, or null while not read yet */
export const buyNowLines = (state: { line: CartLine | null; lines?: CartLine[] } | null) =>
  state === null ? null : (state.lines ?? (state.line ? [state.line] : []));
