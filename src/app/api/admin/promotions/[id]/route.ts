import type { NextRequest } from "next/server";
import { deletePromoDeal, findPromoDeal, updatePromoDeal } from "@/db/queries/content";
import { isUuid, patchOf, promoDealInput } from "@/app/api/_lib/content";
import { toPromoDeal } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { notFound } from "@/app/api/_lib/errors";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/promotions/[id]">;

const load = async (id: string) => {
  const deal = isUuid(id) ? await findPromoDeal(id) : undefined;
  if (!deal) throw notFound("That deal");
  return deal;
};

export const GET = handle<Ctx>("staff", async (_req, ctx) => toPromoDeal(await load((await ctx.params).id)));

export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx) => {
  const current = await load((await ctx.params).id);
  const input = await patchOf(toPromoDeal(current), await req.json().catch(() => ({})), promoDealInput);
  const deal = await updatePromoDeal(current.id, input);
  invalidate(TAGS.site);
  await releasePictures(droppedPictures([current.image], [deal.image])); // the picture this save replaced
  return toPromoDeal(deal);
});

export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const deal = await load((await ctx.params).id);
  await deletePromoDeal(deal.id);
  invalidate(TAGS.site);
  await releasePictures([deal.image]);
  return noContent();
});
