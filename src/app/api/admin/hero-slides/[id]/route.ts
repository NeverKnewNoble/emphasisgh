import type { NextRequest } from "next/server";
import { db } from "@/db";
import { deleteHeroSlide, findHeroSlide, updateHeroSlide } from "@/db/queries/content";
import { heroSlideInput, isUuid, patchOf } from "@/app/api/_lib/content";
import { heroSlideRow } from "@/utils/api/content";
import { toHeroSlide } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { notFound } from "@/app/api/_lib/errors";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/hero-slides/[id]">;

const load = async (id: string) => {
  const slide = isUuid(id) ? await findHeroSlide(id) : undefined;
  if (!slide) throw notFound("That slide");
  return slide;
};

export const GET = handle<Ctx>("staff", async (_req, ctx) => toHeroSlide(await load((await ctx.params).id)));

/* Partial slide, merged over the saved one and checked again for its kind */
export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx) => {
  const current = await load((await ctx.params).id);
  const input = await patchOf(toHeroSlide(current), await req.json().catch(() => ({})), heroSlideInput);
  const slide = await updateHeroSlide(current.id, heroSlideRow(input));
  invalidate(TAGS.site);
  await releasePictures(droppedPictures([current.image, current.mobileImage], [slide.image, slide.mobileImage])); // the pictures this save replaced
  return toHeroSlide(slide);
});

export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const slide = await load((await ctx.params).id);
  await deleteHeroSlide(slide.id);
  invalidate(TAGS.site);
  await releasePictures([slide.image, slide.mobileImage]);
  return noContent();
});
