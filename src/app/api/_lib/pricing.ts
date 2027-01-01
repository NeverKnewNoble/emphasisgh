import "server-only";
import { db } from "@/db";
import type { DeliveryOptionId, Tx } from "@/types/db";
import { findProductByCode, findProductById } from "@/db/queries/catalog";
import { findDeliveryOption } from "@/db/queries/checkout";
import { findSetting } from "@/db/queries/checkout-routes";
import { findReadyItemById, findReadyItemBySlug } from "@/db/queries/ready";
import { findUploads } from "@/db/queries/uploads";
import type { LineInput, PricedLine, PriceOptions } from "@/types/api/pricing";
import type { Selection } from "@/types/product";
import { isUuid, round2, toPricingProduct } from "@/utils/api/pricing";
import {
  basePrice, customSizeProblem, isCustomValue, isMixValue, lineKey, lineOptions, missingOptions, mixGroupOf, parseCustomSize, parseSizeMix,
  selectedColour, sizeKey, sizeMixTotal, tierFor,
} from "@/utils/pricing";
import { READY_COLOR_KEY, readyLineId } from "@/utils/readyItems";
import { unprocessable } from "./errors";

/*
  Server-side pricing for the cart, the guest quote and checkout. Every price comes from
  database rows; nothing about money is read from the browser. The maths is the same code
  the product page uses (utils/pricing.ts), so the shopper sees the same number everywhere.
  Pure helpers (round2, isUuid, subtotalOf, evaluatePromo, toPricingProduct) live in utils/api/pricing.ts.
*/

const problem = (message: string, extra: { name?: string; gone?: boolean } = {}): PricedLine => ({
  ok: false,
  message,
  ...extra,
});

/* ---------- design files ---------- */

/*
  Design files on a line must exist, be design files, have finished uploading, and belong
  to this shopper (an upload made as a guest, with no user, is accepted for anyone holding its id).
*/
async function loadDesignFiles(ids: string[], viewerId: string | null, tx: Tx) {
  const unique = [...new Set(ids)];
  if (!unique.length) return { ok: true as const, ids: [], files: [] };
  const rows = await findUploads(unique, tx);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const files = [];
  for (const id of unique) {
    const u = byId.get(id);
    if (!u || u.kind !== "design_file" || !u.confirmed || (u.userId && u.userId !== viewerId)) return { ok: false as const };
    files.push({ name: u.filename, type: u.mimeType, size: u.sizeBytes });
  }
  return { ok: true as const, ids: unique, files };
}

/* ---------- priceLine ---------- */

/* Prices one line from the database, or says what is wrong with it. */
export async function priceLine(input: LineInput, { viewerId = null, tx = db }: PriceOptions = {}): Promise<PricedLine> {
  return input.kind === "product" ? priceProductLine(input, viewerId, tx) : priceReadyLine(input, tx);
}

async function priceProductLine(
  input: Extract<LineInput, { kind: "product" }>,
  viewerId: string | null,
  tx: Tx,
): Promise<PricedLine> {
  /* stored carts use the row id; carts saved before the database use the EMF code */
  const row = isUuid(input.productId)
    ? await findProductById(input.productId, tx)
    : await findProductByCode(input.productId, tx);
  if (!row) return problem("This product is no longer available.", { gone: true });
  if (row.status !== "published" || !row.category.visible)
    return problem(`${row.name} is no longer available.`, { name: row.name, gone: true });

  const product = toPricingProduct(row);

  const selection: Selection = {};
  for (const g of product.options) {
    const chosen = input.selection[g.id];
    if (chosen && g.choices.some((c) => c.id === chosen)) selection[g.id] = chosen;
    else if (!g.required) selection[g.id] = g.choices[0].id;
  }

  /* a typed size, e.g. { size: "custom:4x2.5ft" }: kept only when this product allows it and it fits.
     The size key may not be an option group at all (products with no size option use "size"). */
  const customKey = sizeKey(product);
  const typed = input.selection[customKey];
  if (isCustomValue(typed)) {
    const cs = product.customSize;
    const size = parseCustomSize(typed, cs);
    const reason = !cs
      ? "Custom sizes aren't available for this product."
      : !size
        ? "Please enter the size again."
        : customSizeProblem(cs, size.w, size.h);
    if (reason) return problem(`Check the custom size for ${row.name}. ${reason}`, { name: row.name });
    selection[customKey] = typed!;
  }

  /* several sizes on one line, e.g. { size: "mix:s=2,m=20,l=5" }: kept only for sizes that can be
     split (clothing), and the sizes must add up to the line's quantity */
  let sizeMix = false;
  if (isMixValue(typed)) {
    const group = mixGroupOf(product);
    const mix = parseSizeMix(typed, group);
    if (!group) return problem(`${row.name} can't be ordered in several sizes on one line.`, { name: row.name });
    if (!mix) return problem(`Check the sizes for ${row.name}. Choose the sizes again.`, { name: row.name });
    const count = sizeMixTotal(mix);
    if (count !== input.quantity)
      return problem(`Check the sizes for ${row.name}. The sizes add up to ${count} but the quantity is ${input.quantity}.`, {
        name: row.name,
      });
    selection[group.id] = typed!;
    sizeMix = true;
  }
  const missing = missingOptions(product, selection);
  if (missing.length)
    return problem(`Choose ${missing.map((g) => g.label.toLowerCase()).join(" and ")} for ${row.name}.`, { name: row.name });

  const minQuantity = Math.max(row.minQuantity, product.tiers[0].qty, 1);
  if (input.quantity < minQuantity)
    return problem(`The smallest order for ${row.name} is ${minQuantity}.`, { name: row.name });

  const files = await loadDesignFiles(input.fileIds ?? [], viewerId, tx);
  if (!files.ok)
    return problem(`A design file for ${row.name} is missing or hasn't finished uploading. Please add it again.`, {
      name: row.name,
    });

  const base = basePrice(product, selection);
  const { discount } = tierFor(product.tiers, input.quantity);
  const unit = round2(base * (1 - discount));
  const image = row.images[0]?.url ?? null;
  const key = lineKey(product, selection);

  return {
    ok: true,
    key,
    kind: "product",
    productId: row.id,
    readyItemId: null,
    readySizeId: null,
    selection,
    fileIds: files.ids,
    line: {
      id: key,
      productId: row.id,
      href: `/shop/${product.categorySlug}/${product.slug}`,
      name: product.name,
      art: product.art,
      color: selectedColour(product, selection),
      ...(image ? { image } : {}),
      options: lineOptions(product, selection),
      quantity: input.quantity,
      basePrice: base,
      tiers: product.tiers,
      unitLabel: product.unitLabel,
      minQuantity,
      ...(files.files.length ? { files: files.files } : {}),
      ...(sizeMix ? { sizeMix: true } : {}),
    },
    snapshot: {
      productCode: row.code,
      image,
      basePrice: base,
      tierDiscount: discount,
      unitPrice: unit,
      lineTotal: round2(unit * input.quantity),
    },
  };
}

async function priceReadyLine(input: Extract<LineInput, { kind: "ready" }>, tx: Tx): Promise<PricedLine> {
  const item = isUuid(input.readyItemId)
    ? await findReadyItemById(input.readyItemId, tx)
    : await findReadyItemBySlug(input.readyItemId, tx);
  if (!item || !item.active) return problem("This item is no longer available.", { gone: true, name: item?.name });

  const allGone = item.soldOut || (item.sizes.length > 0 && item.sizes.every((s) => s.soldOut));
  if (allGone) return problem(`${item.name} is sold out.`, { name: item.name });

  let size: (typeof item.sizes)[number] | undefined;
  if (item.sizes.length) {
    size = input.sizeId ? item.sizes.find((s) => s.id === input.sizeId) : undefined;
    if (!size) return problem(`Choose a size for ${item.name}.`, { name: item.name });
    if (size.soldOut) return problem(`${item.name} in ${size.label} is sold out.`, { name: item.name });
  }

  /* items that come in several colours need one of them; the id is checked against the item's own list */
  const colors = item.colors ?? [];
  let colour: (typeof colors)[number] | undefined;
  if (colors.length) {
    colour = input.colorId ? colors.find((c) => c.id === input.colorId) : undefined;
    if (!colour) return problem(`Choose the colour again for ${item.name}.`, { name: item.name });
  }

  const unit = round2(item.price + (size?.priceDelta ?? 0));
  const image = colour?.image ?? item.images[0] ?? null;
  const key = readyLineId(item.id, size?.id, colour?.id);
  const options = [
    ...(colour ? [{ label: "Colour", value: colour.name }] : []),
    ...(size ? [{ label: "Size", value: size.label }] : []),
  ];

  return {
    ok: true,
    key,
    kind: "ready",
    productId: null,
    readyItemId: item.id,
    readySizeId: size?.id ?? null,
    /* cart_items and order_items keep the colour id here; the order also keeps its name in options */
    selection: colour ? { [READY_COLOR_KEY]: colour.id } : {},
    fileIds: [],
    line: {
      id: key,
      productId: item.id,
      href: `/ready-made/${item.slug}`,
      name: item.name,
      art: item.art,
      color: colour?.hex ?? item.color ?? undefined,
      ...(image ? { image } : {}),
      options,
      kind: "ready",
      ...(size ? { sizeId: size.id } : {}),
      ...(colour ? { colorId: colour.id } : {}),
      quantity: input.quantity,
      basePrice: unit,
      tiers: [{ qty: 1, discount: 0 }],
      unitLabel: "item",
      minQuantity: 1,
    },
    snapshot: {
      productCode: null,
      image,
      basePrice: unit,
      tierDiscount: 0,
      unitPrice: unit,
      lineTotal: round2(unit * input.quantity),
    },
  };
}

/* ---------- rush and delivery ---------- */

/* site_settings.rush_order; null when the studio hasn't set one */
export async function rushSetting(tx: Tx = db) {
  const rush = await findSetting("rush_order", tx);
  return rush && typeof rush.rate === "number" && rush.rate >= 0 ? rush : null;
}

/* The rush fee is worked out on the subtotal before any discount, as the checkout page shows it. */
export async function rushFeeFor(subtotal: number, tx: Tx = db) {
  const rush = await rushSetting(tx);
  if (!rush) throw unprocessable("Rush orders aren't available right now.", { rush: "Rush orders aren't available right now." });
  return round2(subtotal * rush.rate);
}

/* The delivery option from the database: its label and fee. 422 if it is switched off. */
export async function deliveryFor(method: DeliveryOptionId, tx: Tx = db) {
  const option = await findDeliveryOption(method, tx);
  if (!option || !option.active)
    throw unprocessable("That delivery option isn't available. Please choose another.", {
      "delivery.method": "Choose another delivery option",
    });
  return { label: option.label, fee: option.fee };
}
