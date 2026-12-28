import type { CartLine } from "@/types/cart";
import { cartLinesInput } from "../../_lib/cart";
import { body, handle } from "../../_lib/http";
import { priceLine } from "../../_lib/pricing";
import { round2 } from "@/utils/api/pricing";

/*
  POST /api/cart/quote { lines }: trusted prices for a guest cart or the checkout summary.
  → { lines: CartLine[], subtotal, problems: { index, message }[] }
  `lines` holds only the lines that can be bought; `index` points into the lines that were sent.
*/
export const POST = handle("public", async (req, _ctx, viewer) => {
  const { lines: inputs } = await body(req, cartLinesInput);
  const lines: CartLine[] = [];
  const problems: { index: number; message: string }[] = [];
  let subtotal = 0;
  for (const [index, input] of inputs.entries()) {
    const priced = await priceLine(input, { viewerId: viewer?.id ?? null });
    if (!priced.ok) {
      problems.push({ index, message: priced.message });
      continue;
    }
    lines.push(priced.line);
    subtotal += priced.snapshot.lineTotal;
  }
  return { lines, subtotal: round2(subtotal), problems };
});
