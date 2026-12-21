import type { ReadyItem, ReadySize } from "@/types/site";

/* Helpers for the ready-made products the studio sells as they are (safe in client components) */

/* Nothing left to buy: marked sold out, or every size is gone */
export const isSoldOut = (item: ReadyItem) => !!item.soldOut || (item.sizes.length > 0 && item.sizes.every((s) => s.soldOut));

/* Items shoppers can see */
export const liveItems = (items: ReadyItem[]) => items.filter((i) => i.active);

/* The filter chips: every tag in use, in the order items are listed */
export const readyTags = (items: ReadyItem[]) => [...new Set(items.map((i) => i.tag?.trim()).filter((t): t is string => !!t))];

/* The price of one item in the chosen size */
export const sizePrice = (item: ReadyItem, size?: ReadySize) => item.price + (size?.priceDelta ?? 0);

/* Some sizes cost more, so the price reads "From" until one is chosen */
export const hasSizePrices = (item: ReadyItem) => item.sizes.some((s) => (s.priceDelta ?? 0) > 0);
