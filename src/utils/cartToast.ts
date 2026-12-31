import type { CartLine } from "@/types/cart";
import { pluralise } from "./format";

/* The second line of a cart toast: "Business cards, 100 cards" or "Kente scarf, 2 items, size L" */
export function lineSummary(line: Pick<CartLine, "name" | "quantity" | "unitLabel" | "options">) {
  const size = line.options.find((o) => o.label.toLowerCase() === "size")?.value;
  const colour = line.options.find((o) => o.label === "Colour")?.value;
  return [line.name, pluralise(line.quantity, line.unitLabel), colour ?? "", size ? `size ${size}` : ""].filter(Boolean).join(", ");
}
