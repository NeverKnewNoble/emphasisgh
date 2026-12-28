import { after } from "next/server";
import { findTrainingCourse, insertTrainingApplication } from "@/db/queries/content";
import { isUuid, trainingApplicationInput } from "@/app/api/_lib/content";
import { sendEmail, studioEmail } from "@/app/api/_lib/email";
import { esc } from "@/utils/api/email";
import { notFound, unprocessable } from "@/app/api/_lib/errors";
import { body, clientIp, created, handle, rateLimit } from "@/app/api/_lib/http";

const HOUR = 60 * 60 * 1000;

/* "Apply for a course" on /training. The page still opens WhatsApp after this succeeds. */
export const POST = handle("public", async (req) => {
  rateLimit(`training:${clientIp(req)}`, 5, HOUR);
  const input = await body(req, trainingApplicationInput);
  const course = isUuid(input.courseId) ? await findTrainingCourse(input.courseId) : undefined;
  if (!course) throw notFound("That course");
  if (!course.open || course.seats === 0)
    throw unprocessable("This course isn't taking applications right now.", { courseId: "Choose another course" });

  const application = await insertTrainingApplication({ ...input, courseId: course.id, courseTitle: course.title });

  const to = studioEmail();
  if (to)
    after(() =>
      sendEmail({
        to,
        ...(input.email && { replyTo: input.email }),
        subject: `Training application: ${course.title}`,
        html: [
          `<p><strong>${esc(input.name)}</strong> applied for <strong>${esc(course.title)}</strong> (${esc(course.period)}).</p>`,
          `<p>Phone: ${esc(input.phone)}${input.email ? `<br>Email: ${esc(input.email)}` : ""}<br>Experience: ${esc(input.level)}</p>`,
          input.message ? `<p style="white-space:pre-wrap">${esc(input.message)}</p>` : "",
        ].join(""),
      }),
    );

  return created({ id: application.id });
});
