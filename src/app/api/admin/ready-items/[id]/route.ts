import type { NextRequest } from "next/server";
import { db } from "@/db";
import { findReadyItemSlugOwner, listReadySizeIds, syncReadySizes } from "@/db/queries/content-routes";
import { deleteReadyItem, findReadyItemById, updateReadyItem } from "@/db/queries/ready";
import { isUuid, patchOf, readyItemInput } from "@/app/api/_lib/content";
import { readyItemRow, readySizeRows, toReadyItem } from "@/utils/api/content";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { conflict, notFound } from "@/app/api/_lib/errors";
import { handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/ready-items/[id]">;

const load = async (id: string) => {
  const item = isUuid(id) ? await findReadyItemById(id) : undefined;
  if (!item) throw notFound("That product");
  return item;
};

export const GET = handle<Ctx>("staff", async (_req, ctx) => toReadyItem(await load((await ctx.params).id)));

/* Partial ReadyItemInput; sizes, when sent, replace the list (sizes that carry their id are kept) */
export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx) => {
  const current = await load((await ctx.params).id);
  const input = await patchOf(toReadyItem(current), await req.json().catch(() => ({})), readyItemInput);
  const item = await db.transaction(async (tx) => {
    const owner = await findReadyItemSlugOwner(input.slug, tx);
    if (owner && owner.id !== current.id)
      throw conflict("Another product already uses this web address.", { slug: "Another product already uses this web address." });
    await updateReadyItem(current.id, readyItemRow(input), tx);
    await syncReadySizes(current.id, readySizeRows(input, await listReadySizeIds(current.id, tx)), tx);
    return (await findReadyItemById(current.id, tx))!;
  });
  invalidate(TAGS.ready, TAGS.site);
  await releasePictures(droppedPictures(current.images, item.images)); // photos removed or replaced
  return toReadyItem(item);
});

export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const item = await load((await ctx.params).id);
  await deleteReadyItem(item.id);
  invalidate(TAGS.ready, TAGS.site);
  await releasePictures(item.images);
  return noContent();
});
