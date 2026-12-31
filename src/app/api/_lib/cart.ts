import "server-only";
import { z } from "zod";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { deleteCartRows, listCartRows } from "@/db/queries/checkout-routes";
import { upsertCartItem } from "@/db/queries/shopping";
import type { CartLine } from "@/types/cart";
import type { CartProblem, CartView } from "@/types/api/cart";
import type { LineInput, PricedLine } from "@/types/api/pricing";
import { rowToInput, toCartRow } from "@/utils/api/cart";
import { round2 } from "@/utils/api/pricing";
import { addSizeMixes, hasSizeMix } from "@/utils/sizeMix";
import { unprocessable } from "./errors";
import { priceLine } from "./pricing";

/* ---------- input schemas (docs/02, CartLineInput) ---------- */

const quantity = z.number().int("Enter a whole number").min(1, "Enter at least 1").max(100_000, "That's too many");
const id = z.string().trim().min(1).max(120);

/* what the browser sends for a line; nothing about price */
export const cartLineInput = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("product"),
    productId: id,
    selection: z.record(z.string().max(60), z.string().max(120)).default({}),
    quantity,
    fileIds: z.array(z.uuid()).max(20).optional(),
  }),
  z.object({
    kind: z.literal("ready"),
    readyItemId: id,
    sizeId: id.optional(),
    /* ReadyColor id, for items that come in several colours */
    colorId: id.optional(),
    quantity,
  }),
]);

export const cartLinesInput = z.object({ lines: z.array(cartLineInput).max(100, "That's too many lines") });
export const quantityInput = z.object({ quantity });

/* ---------- cart rows ---------- */

/* Prices a line and adds it to the signed-in cart; 422 with the reason when it can't be bought. */
export async function addToServerCart(userId: string, input: LineInput, tx: Tx = db) {
  const priced = await priceLine(input, { viewerId: userId, tx });
  if (!priced.ok) throw unprocessable(priced.message);
  const reason = await saveCartLine(userId, priced, input.quantity, tx);
  if (reason) throw unprocessable(reason);
}

/*
  Saves a priced line to the signed-in cart. The same line again adds to its quantity; a line split
  into several sizes adds to each size instead (the row's sizes must keep adding up to its quantity),
  which gives it new counts and so a new key. Returns why it couldn't be saved, or null.
*/
export async function saveCartLine(
  userId: string,
  priced: Extract<PricedLine, { ok: true }>,
  quantity: number,
  tx: Tx = db,
): Promise<string | null> {
  if (priced.kind === "product" && priced.productId && hasSizeMix(priced.selection)) {
    const same = (await listCartRows(userId, tx)).find((r) => r.lineKey === priced.key);
    const mixed = same ? addSizeMixes(same.selection, priced.selection) : null;
    if (same && mixed) {
      const fileIds = [...new Set([...(same.fileIds ?? []), ...priced.fileIds])];
      const again = await priceLine(
        { kind: "product", productId: priced.productId, selection: mixed.selection, quantity: mixed.total, fileIds },
        { viewerId: userId, tx },
      );
      if (!again.ok) return again.message;
      await deleteCartRows(userId, [same.id], tx);
      return saveCartLine(userId, again, mixed.total, tx);
    }
  }
  await upsertCartItem(toCartRow(userId, priced, quantity), tx);
  return null;
}

/* The signed-in cart, re-priced from the database on every read. */
export async function loadCart(userId: string, tx: Tx = db): Promise<CartView> {
  const rows = await listCartRows(userId, tx);
  const lines: CartLine[] = [];
  const dropped: CartProblem[] = [];
  const drop: string[] = [];
  let subtotal = 0;

  for (const row of rows) {
    const input = rowToInput(row);
    const priced = input ? await priceLine(input, { viewerId: userId, tx }) : null;
    if (!priced || !priced.ok) {
      drop.push(row.id);
      dropped.push({ name: priced?.name, message: priced?.message ?? "An item in your cart is no longer available." });
      continue;
    }
    lines.push({ ...priced.line, id: row.id });
    subtotal += priced.snapshot.lineTotal;
  }

  await deleteCartRows(userId, drop, tx);
  return { lines, subtotal: round2(subtotal), dropped };
}
