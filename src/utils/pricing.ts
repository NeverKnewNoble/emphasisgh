/* Price helpers shared by the product page and the cart (safe to use in client components) */

import type { CustomSize, OptionChoice, OptionGroup, PrintSize, Product, QuantityTier, Selection, SizeUnit } from "@/types/product";
import { formatCedi } from "./format";

const round2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- Custom sizes ----------
   A shopper's own size is kept in the selection under the size option's id (or "size" when the
   product has no size option), e.g. { size: "custom:4x2.5ft" }: width × height in the product's unit. */

export const CUSTOM_PREFIX = "custom:";

/* The product's size option: the one with print sizes, or the one called "size" */
export const sizeGroupOf = (product: Pick<Product, "options">): OptionGroup | undefined =>
  product.options.find((g) => g.choices.some((c) => c.size)) ?? product.options.find((g) => g.id === "size");

/* Where a custom size goes in the selection */
export const sizeKey = (product: Pick<Product, "options">) => sizeGroupOf(product)?.id ?? "size";

export const isCustomValue = (value: string | undefined) => !!value?.startsWith(CUSTOM_PREFIX);

/* "4", "2.5", "29.7": at most two decimals, no trailing zeros */
export const sizeNumber = (n: number) => String(round2(n));

/* the selection value for a typed size */
export const customSizeValue = (w: number, h: number, unit: SizeUnit) => `${CUSTOM_PREFIX}${sizeNumber(w)}x${sizeNumber(h)}${unit}`;

/* { w, h } from a selection value, or null when it isn't a custom size in this product's unit */
export function parseCustomSize(value: string | undefined, cs: CustomSize | undefined): PrintSize | null {
  if (!cs || !value) return null;
  const m = /^custom:(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)(ft|in|cm)$/.exec(value);
  if (!m || m[3] !== cs.unit) return null;
  return { w: Number(m[1]), h: Number(m[2]) };
}

const unitText = (unit: SizeUnit) => (unit === "cm" ? "cm" : unit);

/* Why a typed size can't be ordered, or null when it can. Sides are compared the landscape way round. */
export function customSizeProblem(cs: CustomSize, w: number, h: number): string | null {
  if (!(Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0)) return "Enter a width and a height.";
  const long = Math.max(w, h);
  const short = Math.min(w, h);
  const u = unitText(cs.unit);
  if (long < cs.minW || short < cs.minH) return `The smallest size is ${sizeNumber(cs.minW)} × ${sizeNumber(cs.minH)} ${u}.`;
  if (long > cs.maxW || short > cs.maxH) return `The largest size is ${sizeNumber(cs.maxW)} × ${sizeNumber(cs.maxH)} ${u}.`;
  return null;
}

/* What a typed size adds to the unit price: each square unit above the smallest size costs the rate */
export const customSizeExtra = (cs: CustomSize, w: number, h: number) =>
  round2(Math.max(0, w * h - cs.minW * cs.minH) * cs.rate);

const TO_CM: Record<SizeUnit, number> = { ft: 30.48, in: 2.54, cm: 1 };

/* "Custom: 4 × 2.5 ft (122 × 76 cm)" or "Custom: 8 × 8 cm" */
export function customSizeLabel(cs: CustomSize, { w, h }: PrintSize) {
  const typed = `${sizeNumber(w)} × ${sizeNumber(h)} ${unitText(cs.unit)}`;
  if (cs.unit === "cm") return `Custom: ${typed}`;
  const cm = (n: number) => Math.round(n * TO_CM[cs.unit]);
  return `Custom: ${typed} (${cm(w)} × ${cm(h)} cm)`;
}

/* The shopper's custom size, when one is chosen and allowed */
export function customSizeOf(product: Pick<Product, "options" | "customSize">, selection: Selection): PrintSize | null {
  const cs = product.customSize;
  const size = parseCustomSize(selection[sizeKey(product)], cs);
  return cs && size && !customSizeProblem(cs, size.w, size.h) ? size : null;
}

/* ---------- Several sizes in one order ----------
   Clothing-style sizes (no print size) can be split, e.g. 2 small, 20 medium and 5 large shirts on one
   line. The split is kept in the selection under the size key as "mix:s=2,m=20,l=5"; the line's
   quantity must equal the total. */

export const MIX_PREFIX = "mix:";

export type SizeMix = { id: string; count: number }[];

export const isMixValue = (value: string | undefined) => !!value?.startsWith(MIX_PREFIX);

/* The size option that can be split, or undefined (print sizes and custom sizes can't) */
export function mixGroupOf(product: Pick<Product, "options" | "customSize">): OptionGroup | undefined {
  if (product.customSize) return undefined;
  const g = sizeGroupOf(product);
  return g && g.choices.length > 1 && g.choices.every((c) => !c.size) ? g : undefined;
}

/* the selection value for a split, in the option's own order, leaving out sizes with none */
export function sizeMixValue(group: OptionGroup, counts: Record<string, number>) {
  const parts = group.choices
    .filter((c) => Number.isInteger(counts[c.id]) && counts[c.id] > 0)
    .map((c) => `${c.id}=${counts[c.id]}`);
  return `${MIX_PREFIX}${parts.join(",")}`;
}

/* [{ id, count }] from a selection value, or null when it isn't a valid split of this option */
export function parseSizeMix(value: string | undefined, group: OptionGroup | undefined): SizeMix | null {
  if (!group || !isMixValue(value)) return null;
  const body = value!.slice(MIX_PREFIX.length);
  if (!body) return null;
  const out: SizeMix = [];
  for (const part of body.split(",")) {
    const m = /^([^=,]+)=(\d{1,6})$/.exec(part);
    if (!m) return null;
    const count = Number(m[2]);
    if (count < 1 || !group.choices.some((c) => c.id === m[1]) || out.some((e) => e.id === m[1])) return null;
    out.push({ id: m[1], count });
  }
  return out;
}

export const sizeMixTotal = (mix: SizeMix) => mix.reduce((n, e) => n + e.count, 0);

/* The shopper's split of sizes, when one is chosen and valid */
export function sizeMixOf(product: Pick<Product, "options" | "customSize">, selection: Selection): SizeMix | null {
  const g = mixGroupOf(product);
  return g ? parseSizeMix(selection[g.id], g) : null;
}

/* "S × 2, M × 20, L × 5" */
export function sizeMixLabel(group: OptionGroup, mix: SizeMix) {
  return mix.map((e) => `${group.choices.find((c) => c.id === e.id)?.label ?? e.id} × ${e.count}`).join(", ");
}

/* First choice of every option group; groups the shopper must choose start empty */
export const defaultSelection = (product: Product): Selection =>
  Object.fromEntries(product.options.map((g) => [g.id, g.required ? "" : g.choices[0].id]));

/* Required option groups with nothing chosen yet */
export const missingOptions = (product: Product, selection: Selection) => {
  const custom = customSizeOf(product, selection) || sizeMixOf(product, selection) ? sizeKey(product) : null;
  return product.options.filter((g) => g.required && g.id !== custom && !g.choices.some((c) => c.id === selection[g.id]));
};

/* The best price break the quantity qualifies for */
export const tierFor = (tiers: QuantityTier[], qty: number) =>
  [...tiers].reverse().find((t) => qty >= t.qty) ?? tiers[0];

/* Unit price with the chosen options, before any quantity discount.
   Extra amounts are added first, then multipliers such as double-sided printing apply to the lot. */
export function basePrice(product: Product, selection: Selection) {
  const custom = customSizeOf(product, selection);
  const key = custom ? sizeKey(product) : null;
  let extras = custom && product.customSize ? customSizeExtra(product.customSize, custom.w, custom.h) : 0;
  let factor = 1;
  const mix = sizeMixOf(product, selection);
  const mixGroup = mix ? mixGroupOf(product) : undefined;
  for (const g of product.options) {
    if (g.id === key) continue;
    if (mix && mixGroup && g.id === mixGroup.id) {
      /* each size's extra, weighted by how many of that size are ordered */
      const total = sizeMixTotal(mix);
      for (const e of mix) {
        const c = g.choices.find((x) => x.id === e.id);
        extras += ((c?.priceDelta ?? 0) * e.count) / total;
        factor *= ((c?.priceFactor ?? 1) - 1) * (e.count / total) + 1;
      }
      continue;
    }
    const choice = g.choices.find((c) => c.id === selection[g.id]);
    extras += choice?.priceDelta ?? 0;
    factor *= choice?.priceFactor ?? 1;
  }
  return Math.round((product.unitPrice + extras) * factor * 100) / 100;
}

/* Unit price for the chosen options and quantity, rounded to the pesewa */
export function priceEach(product: Product, selection: Selection, qty: number) {
  const { discount } = tierFor(product.tiers, qty);
  return Math.round(basePrice(product, selection) * (1 - discount) * 100) / 100;
}

/* The colour of the selected swatch, used to recolour the product drawing */
export function selectedColour(product: Product, selection: Selection) {
  const swatches = product.options.find((g) => g.display === "swatch");
  return swatches?.choices.find((c) => c.id === selection[swatches.id])?.hex ?? product.color;
}

const cm = (inches: number) => Math.round(inches * 2.54);

/* "76 × 183 cm (30 × 72 in)", width first; vertical turns it round */
export function sizeLabel({ w, h }: PrintSize, vertical = false) {
  const [a, b] = vertical ? [h, w] : [w, h];
  return `${cm(a)} × ${cm(b)} cm (${a} × ${b} in)`;
}

/* What a choice reads as on the page and in the cart: sizes follow the chosen orientation */
export const choiceLabel = (choice: OptionChoice, selection: Selection) =>
  choice.size ? sizeLabel(choice.size, selection.orientation === "vertical") : choice.label;

/* The cart line id: the product and every choice, so the same item with other choices is its own line */
export function lineKey(product: Product, selection: Selection) {
  const parts = [product.id, ...product.options.map((g) => selection[g.id] ?? "")];
  const key = sizeKey(product);
  if (!product.options.some((g) => g.id === key) && customSizeOf(product, selection)) parts.push(selection[key]);
  return parts.join(":");
}

/* The choices as the cart, checkout and order show them, e.g. { label: "Size", value: "Custom: 4 × 2 ft (122 × 61 cm)" } */
export function lineOptions(product: Product, selection: Selection) {
  const custom = customSizeOf(product, selection);
  const key = sizeKey(product);
  const mix = sizeMixOf(product, selection);
  const out: { label: string; value: string }[] = [];
  for (const g of product.options) {
    if (mix && g.id === key) {
      out.push({ label: g.label, value: sizeMixLabel(g, mix) });
      continue;
    }
    if (custom && product.customSize && g.id === key) {
      out.push({ label: g.label, value: customSizeLabel(product.customSize, custom) });
      continue;
    }
    const choice = g.choices.find((c) => c.id === selection[g.id]);
    if (choice) out.push({ label: g.label, value: choiceLabel(choice, selection) });
  }
  if (custom && product.customSize && !product.options.some((g) => g.id === key))
    out.push({ label: "Size", value: customSizeLabel(product.customSize, custom) });
  return out;
}

/* What a choice adds to the price, e.g. "+GH₵ 20" or "+60%" */
export function extraText(c: OptionChoice) {
  if (c.priceDelta) return `+${formatCedi(c.priceDelta)}`;
  if (c.priceFactor && c.priceFactor > 1) return `+${Math.round((c.priceFactor - 1) * 100)}%`;
  return null;
}

/* An added price, e.g. "+GH₵ 20", or null when there is none */
export const priceText = (d?: number) => (d ? `+${formatCedi(d)}` : null);
