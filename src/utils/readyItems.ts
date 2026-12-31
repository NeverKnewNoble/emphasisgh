import type { ArtKind } from "@/types/art";
import type { ReadyItemInput, ReadySectionInput } from "@/types/services";
import type { ReadyColor, ReadyItem, ReadySection, ReadySize } from "@/types/site";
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

/* ---------- Shop page sections, colours and cart lines ---------- */

/* cart_items.selection / order_items.selection key that keeps a ready line's colour id */
export const READY_COLOR_KEY = "color";

/* A ready cart line's id: "item:size" ("item:one-size" without sizes), plus ":colour" when one was picked */
export const readyLineId = (itemId: string, sizeId?: string, colorId?: string) =>
  [itemId, sizeId ?? "one-size", ...(colorId ? [colorId] : [])].join(":");

/* The photo to show for a colour: its own, or the item's main photo */
export const colorPhoto = (item: ReadyItem, color?: ReadyColor) => color?.image ?? item.images[0];

/* The Shop page groups in shop order (storefront; the admin uses sectionGroups) (the order of each group's first section), e.g. Clothing → T-shirts, Polo shirts */
export function shopGroups(sections: ReadySection[]) {
  const groups: { name: string; slug: string; sections: ReadySection[] }[] = [];
  for (const s of [...sections].sort((a, b) => a.position - b.position)) {
    const name = s.group.trim() || "More";
    const g = groups.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (g) g.sections.push(s);
    else groups.push({ name, slug: slugify(name), sections: [s] });
  }
  return groups;
}

/* The live items listed under a section */
export const itemsIn = (items: ReadyItem[], section: Pick<ReadySection, "id">) => items.filter((i) => i.sectionId === section.id);

/* A drawing for a section with no picture and no products yet, guessed from its name */
const ART_BY_NAME: [RegExp, ArtKind][] = [
  [/polo/i, "polo"],
  [/hood|sweat/i, "hoodie"],
  [/jacket|coat/i, "jacket"],
  [/tank|vest/i, "tank"],
  [/shirt|tee/i, "tee"],
  [/short/i, "shorts"],
  [/apron/i, "apron"],
  [/beanie/i, "beanie"],
  [/visor/i, "visor"],
  [/cap|hat|head/i, "cap"],
  [/tote/i, "tote"],
  [/drawstring/i, "drawstring"],
  [/backpack/i, "backpack"],
  [/laptop/i, "laptop-bag"],
  [/duffel|travel/i, "duffel"],
  [/bag/i, "tote"],
  [/mug|cup/i, "mug"],
  [/bottle|flask|drink/i, "bottle"],
  [/pen/i, "pen"],
  [/lanyard/i, "lanyard"],
  [/umbrella/i, "umbrella"],
  [/calendar/i, "calendar"],
  [/sticker/i, "stickers"],
  [/poster/i, "poster"],
];

/* What a section tile shows: its picture, else the first product's photo or drawing, else a drawing for its name */
export function sectionArt(section: ReadySection, items: ReadyItem[]) {
  const first = itemsIn(items, section)[0];
  if (section.picture) return { image: section.picture };
  if (first?.images[0]) return { image: first.images[0] };
  if (first) return { art: first.art, color: first.color };
  return { art: ART_BY_NAME.find(([re]) => re.test(section.name))?.[1] ?? ("promo-items" as ArtKind) };
}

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
  colors: [],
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
  sectionId: item.sectionId ?? null,
  colors: item.colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex, image: c.image ?? null })),
  stockNote: item.stockNote ?? null,
  soldOut: !!item.soldOut,
  active: item.active,
  featured: item.featured,
});

/* ---------- Admin "Shop sections" and product colours ---------- */

/* A new, empty Shop page section */
export const blankSection = (group = ""): ReadySection => ({
  id: "new-ready-section",
  slug: "",
  name: "",
  group,
  position: 0,
  visible: true,
});

/* The editor's section as the API body; an empty picture is sent as null so PATCH clears it */
export const toReadySectionInput = (s: ReadySection): ReadySectionInput => ({
  slug: s.slug || null,
  name: s.name,
  group: s.group,
  picture: s.picture ?? null,
  visible: s.visible,
});

/* the group headings in list order (first appearance), each with its sections */
export const sectionGroups = (sections: ReadySection[]) => {
  const groups = new Map<string, ReadySection[]>();
  for (const s of sections) groups.set(s.group, [...(groups.get(s.group) ?? []), s]);
  return [...groups].map(([group, items]) => ({ group, items }));
};

/* An id for a new colour that no other colour of the item uses */
export const colorId = (name: string, taken: ReadyColor[]) => {
  const base = slugify(name) || "colour";
  let id = base;
  for (let n = 2; taken.some((c) => c.id === id); n++) id = `${base}-${n}`;
  return id;
};
