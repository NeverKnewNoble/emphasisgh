import type { NextRequest } from "next/server";
import { deletePromoCode, findPromoCode, updatePromoCode } from "@/db/queries/checkout";
import { findPromoCodeById } from "@/db/queries/content-routes";
import { isUuid, patchOf, promoCodeInput } from "@/app/api/_lib/content";
import { promoCodeForPatch, toPromoCode } from "@/utils/api/content";
import { conflict, notFound } from "@/app/api/_lib/errors";
import { handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/promo-codes/[id]">;

const load = async (id: string) => {
  const promo = isUuid(id) ? await findPromoCodeById(id) : undefined;
  if (!promo) throw notFound("That promo code");
  return promo;
};

export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx) => {
  const current = await load((await ctx.params).id);
  const input = await patchOf(promoCodeForPatch(current), await req.json().catch(() => ({})), promoCodeInput);
  const same = await findPromoCode(input.code);
  if (same && same.id !== current.id) throw conflict("That code already exists.", { code: "That code already exists." });
  const [promo] = await updatePromoCode(current.id, input);
  return toPromoCode(promo);
});

/* Orders keep their copy of the code; their promo_code_id is cleared */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const promo = await load((await ctx.params).id);
  await deletePromoCode(promo.id);
  return noContent();
});
