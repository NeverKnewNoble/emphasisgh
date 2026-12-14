import type { CartLine } from "@/types/cart";
import { formatCedi, pluralise } from "./format";
import { tierFor } from "./pricing";

/* A tiny cart store saved in the browser, shared by every component that reads it.
   Replace with a server-side cart once accounts and checkout exist. */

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
  const lines = read();
  const existing = lines.find((l) => l.id === line.id);
  write(
    existing
      ? lines.map((l) =>
            l.id === line.id ? { ...l, quantity: l.quantity + line.quantity, files: [...(l.files ?? []), ...(line.files ?? [])] } : l,
          )
      : [...lines, line],
  );
}

export function setLineQuantity(id: string, quantity: number) {
  write(read().map((l) => (l.id === id ? { ...l, quantity: Math.max(l.minQuantity, quantity) } : l)));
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
