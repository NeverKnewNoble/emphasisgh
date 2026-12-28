import { db } from "@/db";
import { insertTrainingCourse, listTrainingCourses } from "@/db/queries/content";
import { nextPosition } from "@/db/queries/content-routes";
import { trainingCourses } from "@/db/schema";
import { trainingInput } from "@/app/api/_lib/content";
import { toTrainingSession } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { body, created, handle } from "@/app/api/_lib/http";

/* Every course, open or not */
export const GET = handle("staff", async () => (await listTrainingCourses()).map(toTrainingSession));

export const POST = handle("staff", async (req) => {
  const input = await body(req, trainingInput);
  const course = await db.transaction(async (tx) =>
    insertTrainingCourse({ ...input, position: await nextPosition(trainingCourses, tx) }, tx),
  );
  invalidate(TAGS.site);
  return created(toTrainingSession(course));
});
