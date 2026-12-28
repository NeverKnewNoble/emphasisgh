import { z } from "zod";
import { findPromoCode } from "@/db/queries/checkout";
import { unprocessable } from "../../_lib/errors";
import { body, clientIp, handle, rateLimit } from "../../_lib/http";
import { evaluatePromo } from "@/utils/api/pricing";

const promoCheckInput = z.object({
  code: z.string().trim().min(1, "Enter a code").max(40),
  subtotal: z.number().nonnegative().max(10_000_000),
});

/*
  POST /api/promo-codes/check { code, subtotal } → { code, discount, label }, or 422 with the reason.
  The discount is a preview on the subtotal the browser shows; checkout works it out again.
*/
export const POST = handle("public", async (req) => {
  rateLimit(`promo:${clientIp(req)}`, 30, 15 * 60 * 1000);
  const { code, subtotal } = await body(req, promoCheckInput);
  const result = evaluatePromo(await findPromoCode(code), subtotal);
  if (!result.ok) throw unprocessable(result.reason, { code: result.reason });
  return { code: result.promo.code, discount: result.discount, label: result.label };
});
