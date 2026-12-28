import type { ReadyItemInput } from "@/types/services";
import type { ReadyItem, ReadySize } from "@/types/site";
import { slugify } from "./format";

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

/* ---------- Admin "Products for sale" editor ---------- */

/* The sizes on a tile, with the sold-out ones named */
export const sizeSummary = (item: ReadyItem) => {
  if (!item.sizes.length) return "One size";
  const out = item.sizes.filter((s) => s.soldOut).map((s) => s.label);
  const labels = item.sizes.map((s) => s.label).join(", ");
  return out.length ? `${labels}. Sold out: ${out.join(", ")}` : labels;
};

/* measured sizes are kept in inches, like the banner sizes; cm are worked out for the label */
export const toInches = (n: number, unit: "cm" | "in") => (unit === "in" ? n : Math.round((n / 2.54) * 10) / 10);

/* An id for a new size that no other size of the item uses */
export const sizeId = (label: string, taken: ReadySize[]) => {
  const base = slugify(label) || "size";
  let id = base;
  for (let n = 2; taken.some((s) => s.id === id); n++) id = `${base}-${n}`;
  return id;
};

/* A new, empty product for sale */
export const blankItem = (): ReadyItem => ({
  id: "new-ready-item",
  slug: "",
  name: "",
  description: "",
  price: 0,
  images: [],
  art: "promo-items",
  sizes: [],
  active: true,
  featured: false,
});

/* The editor's product as the API body (ReadyItemInput). Optional fields left empty are sent as
   null, because on PATCH a field left out keeps its saved value and null clears it. The id of a
   size the admin just added is not one of the item's own, so the server gives it a new one. */
export const toReadyItemInput = (item: ReadyItem): ReadyItemInput => ({
  slug: item.slug || null,
  name: item.name,
  description: item.description,
  price: item.price,
  was: item.was ?? null,
  images: item.images,
  art: item.art,
  color: item.color ?? null,
  sizes: item.sizes.map((s) => ({
    id: s.id,
    label: s.label,
    size: s.size ?? null,
    priceDelta: s.priceDelta ?? 0,
    soldOut: !!s.soldOut,
  })),
  tag: item.tag ?? null,
  stockNote: item.stockNote ?? null,
  soldOut: !!item.soldOut,
  active: item.active,
  featured: item.featured,
});
