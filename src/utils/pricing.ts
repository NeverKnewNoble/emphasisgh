/* Price helpers shared by the product page and the cart (safe to use in client components) */

import type { Product, QuantityTier, Selection } from "@/types/product";

/* First choice of every option group */
export const defaultSelection = (product: Product): Selection =>
  Object.fromEntries(product.options.map((g) => [g.id, g.choices[0].id]));

/* The best price break the quantity qualifies for */
export const tierFor = (tiers: QuantityTier[], qty: number) =>
  [...tiers].reverse().find((t) => qty >= t.qty) ?? tiers[0];

/* Unit price with the chosen options, before any quantity discount */
export function basePrice(product: Product, selection: Selection) {
  const extras = product.options.reduce((sum, g) => {
    const choice = g.choices.find((c) => c.id === selection[g.id]);
    return sum + (choice?.priceDelta ?? 0);
  }, 0);
  return product.unitPrice + extras;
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
