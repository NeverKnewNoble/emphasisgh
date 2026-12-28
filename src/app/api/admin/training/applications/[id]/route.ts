import { db } from "@/db";
import { findTrainingApplication, setTrainingApplicationStatus, takeTrainingSeat } from "@/db/queries/content-routes";
import { applicationStatusInput, isUuid } from "@/app/api/_lib/content";
import { APPLICATION_NEXT, toTrainingApplication } from "@/utils/api/content";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { conflict, notFound } from "@/app/api/_lib/errors";
import { body, handle } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/training/applications/[id]">;

/* { status }: new → contacted → enrolled or declined. Enrolling takes one seat when the course counts them. */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const { id } = await ctx.params;
  const { status } = await body(req, applicationStatusInput);
  const { row, seatTaken } = await db.transaction(async (tx) => {
    const current = isUuid(id) ? await findTrainingApplication(id, tx) : undefined;
    if (!current) throw notFound("That application");
    if (current.status === status) return { row: current, seatTaken: false };
    if (!APPLICATION_NEXT[current.status].includes(status))
      throw conflict(`An application that is ${current.status} can't be marked ${status}.`);
    const row = await setTrainingApplicationStatus(current.id, status, tx);
    const take = status === "enrolled" && !!current.courseId;
    if (take) await takeTrainingSeat(current.courseId!, tx);
    return { row, seatTaken: take };
  });
  if (seatTaken) invalidate(TAGS.site);
  return toTrainingApplication(row);
});
