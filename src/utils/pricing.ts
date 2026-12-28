/* Price helpers shared by the product page and the cart (safe to use in client components) */

import type { OptionChoice, PrintSize, Product, QuantityTier, Selection } from "@/types/product";
import { formatCedi } from "./format";

/* First choice of every option group; groups the shopper must choose start empty */
export const defaultSelection = (product: Product): Selection =>
  Object.fromEntries(product.options.map((g) => [g.id, g.required ? "" : g.choices[0].id]));

/* Required option groups with nothing chosen yet */
export const missingOptions = (product: Product, selection: Selection) =>
  product.options.filter((g) => g.required && !g.choices.some((c) => c.id === selection[g.id]));

/* The best price break the quantity qualifies for */
export const tierFor = (tiers: QuantityTier[], qty: number) =>
  [...tiers].reverse().find((t) => qty >= t.qty) ?? tiers[0];

/* Unit price with the chosen options, before any quantity discount.
   Extra amounts are added first, then multipliers such as double-sided printing apply to the lot. */
export function basePrice(product: Product, selection: Selection) {
  let extras = 0;
  let factor = 1;
  for (const g of product.options) {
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

/* What a choice adds to the price, e.g. "+GH₵ 20" or "+60%" */
export function extraText(c: OptionChoice) {
  if (c.priceDelta) return `+${formatCedi(c.priceDelta)}`;
  if (c.priceFactor && c.priceFactor > 1) return `+${Math.round((c.priceFactor - 1) * 100)}%`;
  return null;
}

/* An added price, e.g. "+GH₵ 20", or null when there is none */
export const priceText = (d?: number) => (d ? `+${formatCedi(d)}` : null);
