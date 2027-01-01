import type { CartDisplayLine, CartLine, SavedPromo } from "@/types/cart";
import type { PendingPayment } from "@/types/checkout";
import type { CartLineInput, CartQuote, CartView } from "@/types/services";
import { formatCedi, pluralise } from "./format";
import { deviceLineInput } from "./deviceMerge";
import { createLocalStore } from "./localStore";
import { tierFor } from "./pricing";
import { addSizeMixes, hasSizeMix } from "./sizeMix";

/* The guest cart, saved in the browser and shared by every component that reads it.
   Signed-in shoppers use the server cart (useCart / useCartActions); this store is moved
   to the account by the sign-in merge. */

const KEY = "emfarsis-cart";
const listeners = new Set<() => void>();
let cache: CartLine[] | null = null;

function read(): CartLine[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]") as CartLine[];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // storage full or blocked: keep the in-memory cart for this visit
  }
  listeners.forEach((l) => l());
}

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  // keep tabs in sync
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const getCartSnapshot = () => read();

/* null on the server: the cart is unknown until the browser has read it */
export const getCartServerSnapshot = () => null;

export function addToCart(line: CartLine) {
  write(withLine(read(), line));
}

/* the lines with one more added: the same line adds to the quantity (and to each size of a split) */
function withLine(lines: CartLine[], line: CartLine): CartLine[] {
  const existing = lines.find((l) => l.id === line.id);
  if (!existing) return [...lines, line];
  const mixed = existing.selection && line.selection ? addSizeMixes(existing.selection, line.selection) : null;
  if (!mixed) return lines.map((l) => (l.id === line.id ? mergeLines(l, line) : l));
  /* new counts give a new line id; that may match yet another line, which then takes it in */
  let id = existing.id;
  for (const [k, v] of Object.entries(existing.selection ?? {})) if (v !== mixed.selection[k]) id = id.replace(v, mixed.selection[k]);
  const merged: CartLine = { ...mergeLines(existing, line), id, selection: mixed.selection, quantity: mixed.total, sizeMix: true };
  return withLine(
    lines.filter((l) => l.id !== existing.id),
    merged,
  );
}

/* lines split into several sizes: their quantity is the sizes' total, changed only on the product page */
export const isSizeMixLine = (line: Pick<CartLine, "sizeMix" | "selection">) => !!line.sizeMix || hasSizeMix(line.selection);

export function setLineQuantity(id: string, quantity: number) {
  write(read().map((l) => (l.id === id && !isSizeMixLine(l) ? { ...l, quantity: Math.max(l.minQuantity, quantity) } : l)));
}

export function clearCart() {
  write([]);
}

export function removeFromCart(id: string) {
  write(read().filter((l) => l.id !== id));
}

export const cartCount = (lines: CartLine[]) => lines.length;

/* Unit price for a line at its current quantity, after any price break */
export const lineUnitPrice = (line: CartLine) =>
  Math.round(line.basePrice * (1 - tierFor(line.tiers, line.quantity).discount) * 100) / 100;

export const lineTotal = (line: CartLine) => Math.round(lineUnitPrice(line) * line.quantity * 100) / 100;

export const cartSubtotal = (lines: CartLine[]) =>
  Math.round(lines.reduce((sum, l) => sum + lineTotal(l), 0) * 100) / 100;

/* WhatsApp link with the whole order typed out, used until online checkout exists */
export function whatsappOrderUrl(lines: CartLine[], phone: string) {
  const items = lines.map(
    (l, i) =>
      `${i + 1}. ${l.name}, ${pluralise(l.quantity, l.unitLabel)} (${l.options.map((o) => `${o.label}: ${o.value}`).join(", ")}): ${formatCedi(lineTotal(l))}${
        l.files?.length ? `\n   Design files to send: ${l.files.map((f) => f.name).join(", ")}` : ""
      }`,
  );
  const text = ["Hello EMFARSIS, I'd like to place this order:", "", ...items, "", `Subtotal: ${formatCedi(cartSubtotal(lines))}`].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/* the same line added twice: quantities add up, design files are kept together */
function mergeLines(a: CartLine, b: CartLine): CartLine {
  const fileIds = [...new Set([...(a.fileIds ?? []), ...(b.fileIds ?? [])])];
  return {
    ...a,
    quantity: a.quantity + b.quantity,
    files: [...(a.files ?? []), ...(b.files ?? [])],
    ...(fileIds.length ? { fileIds } : {}),
  };
}

/* ---------- device line → API line ---------- */

/* What POST /api/cart/quote, /api/cart/merge and /api/checkout expect for a device line
   (the same mapping the sign-in merge uses) */
export const toLineInput = (line: CartLine): CartLineInput => deviceLineInput(line);

export const toLineInputs = (lines: CartLine[]) => lines.map(toLineInput);

/*
  Device lines with the server's prices from POST /api/cart/quote. The quote's `lines` hold only the
  lines that can be bought, in order; `problems[].index` points into the lines that were sent.
  A quote for a different set of lines (kept while the next one loads) is ignored.
*/
export function withQuote(lines: CartLine[], quote: CartQuote | undefined): CartDisplayLine[] {
  if (!quote || quote.lines.length + quote.problems.length !== lines.length) return lines;
  const problems = new Map(quote.problems.map((p) => [p.index, p.message]));
  let next = 0;
  return lines.map((line, i) => {
    const problem = problems.get(i);
    if (problem) return { ...line, problem };
    const q = quote.lines[next++];
    if (!q) return line;
    return {
      ...line,
      name: q.name,
      options: q.options,
      basePrice: q.basePrice,
      tiers: q.tiers,
      minQuantity: q.minQuantity,
      unitLabel: q.unitLabel,
      image: q.image ?? line.image,
    };
  });
}

/* subtotal of the lines that can be bought */
export const buyableSubtotal = (lines: CartDisplayLine[]) => cartSubtotal(lines.filter((l) => !l.problem));

/* ---------- server cart helpers ---------- */

export const EMPTY_CART_VIEW: CartView = { lines: [], subtotal: 0, dropped: [] };

/* the server cart with one line's quantity changed, for the optimistic stepper */
export function withQuantity(view: CartView, id: string, quantity: number): CartView {
  const lines = view.lines.map((l) => (l.id === id && !isSizeMixLine(l) ? { ...l, quantity: Math.max(l.minQuantity, quantity) } : l));
  return { ...view, lines, subtotal: cartSubtotal(lines) };
}

/* ---------- promo code kept until checkout ---------- */

const promoStore = createLocalStore<{ promo: SavedPromo | null }>("emfarsis-promo", { promo: null });

export const subscribePromo = promoStore.subscribe;
export const getPromoSnapshot = promoStore.get;
export const getPromoServerSnapshot = promoStore.getServer;
export const savePromo = (promo: SavedPromo | null) => promoStore.set({ promo });

/* the discount for this subtotal, or 0 when the code was checked against another one */
export const promoDiscount = (promo: SavedPromo | null | undefined, subtotal: number) =>
  promo && Math.abs(promo.subtotal - subtotal) < 0.005 ? promo.discount : 0;

/* ---------- order waiting for its Paystack payment (this tab only) ---------- */

const PENDING_KEY = "emfarsis-pending-payment";

/* guests need the phone on the order to read its status when Paystack sends them back */
export function savePendingPayment(pending: PendingPayment) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    // storage blocked: signed-in shoppers can still see the status, guests are offered WhatsApp
  }
}

export function readPendingPayment(number: string): PendingPayment | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null") as PendingPayment | null;
    return saved?.number === number ? saved : null;
  } catch {
    return null;
  }
}
