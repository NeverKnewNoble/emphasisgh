import { findPromoCode, insertPromoCode, listPromoCodes } from "@/db/queries/checkout";
import { promoCodeInput } from "@/app/api/_lib/content";
import { toPromoCode } from "@/utils/api/content";
import { conflict } from "@/app/api/_lib/errors";
import { body, created, handle } from "@/app/api/_lib/http";

/* Promo codes are only read at checkout (never cached), so nothing to invalidate */
export const GET = handle("staff", async () => (await listPromoCodes()).map(toPromoCode));

export const POST = handle("staff", async (req) => {
  const input = await body(req, promoCodeInput);
  if (await findPromoCode(input.code)) throw conflict("That code already exists.", { code: "That code already exists." });
  return created(toPromoCode(await insertPromoCode(input)));
});
