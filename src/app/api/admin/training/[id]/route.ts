import type { NextRequest } from "next/server";
import { deleteTrainingCourse, findTrainingCourse, updateTrainingCourse } from "@/db/queries/content";
import { isUuid, patchOf, trainingInput } from "@/app/api/_lib/content";
import { toTrainingSession } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { notFound } from "@/app/api/_lib/errors";
import { handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/training/[id]">;

const load = async (id: string) => {
  const course = isUuid(id) ? await findTrainingCourse(id) : undefined;
  if (!course) throw notFound("That course");
  return course;
};

export const GET = handle<Ctx>("staff", async (_req, ctx) => toTrainingSession(await load((await ctx.params).id)));

export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx) => {
  const current = await load((await ctx.params).id);
  const input = await patchOf(toTrainingSession(current), await req.json().catch(() => ({})), trainingInput);
  const course = await updateTrainingCourse(current.id, input);
  invalidate(TAGS.site);
  return toTrainingSession(course);
});

/* Applications stay, with the course title they were copied with */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const course = await load((await ctx.params).id);
  await deleteTrainingCourse(course.id);
  invalidate(TAGS.site);
  return noContent();
});
