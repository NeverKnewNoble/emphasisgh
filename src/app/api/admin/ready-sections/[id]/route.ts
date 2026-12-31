import type { NextRequest } from "next/server";
import { db } from "@/db";
import { deleteReadySection, findReadySectionById, findReadySectionSlugOwner, updateReadySection } from "@/db/queries/ready-sections";
import { isUuid, patchOf, readySectionInput } from "@/app/api/_lib/content";
import { readySectionRow, toReadySection } from "@/utils/api/content";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { conflict, notFound } from "@/app/api/_lib/errors";
import { handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/ready-sections/[id]">;

const TAKEN = "Another section already uses this web address.";

const load = async (id: string) => {
  const section = isUuid(id) ? await findReadySectionById(id) : undefined;
  if (!section) throw notFound("That section");
  return section;
};

export const GET = handle<Ctx>("staff", async (_req, ctx) => toReadySection(await load((await ctx.params).id)));

/* Partial ReadySectionInput, merged over the saved section; null clears the picture */
export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx) => {
  const current = await load((await ctx.params).id);
  const input = await patchOf(toReadySection(current), await req.json().catch(() => ({})), readySectionInput);
  const section = await db.transaction(async (tx) => {
    const owner = await findReadySectionSlugOwner(input.slug, tx);
    if (owner && owner.id !== current.id) throw conflict(TAKEN, { slug: TAKEN });
    return updateReadySection(current.id, readySectionRow(input), tx);
  });
  invalidate(TAGS.ready, TAGS.site);
  await releasePictures(droppedPictures([current.picture], [section.picture])); // picture replaced or removed
  return toReadySection(section);
});

/* Its products stay and are no longer in a section */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const section = await load((await ctx.params).id);
  await deleteReadySection(section.id);
  invalidate(TAGS.ready, TAGS.site);
  await releasePictures([section.picture]);
  return noContent();
});
