import { after } from "next/server";
import { insertContactMessage } from "@/db/queries/content";
import { contactInput } from "@/app/api/_lib/content";
import { sendEmail, studioEmail } from "@/app/api/_lib/email";
import { esc } from "@/utils/api/email";
import { body, clientIp, created, handle, rateLimit } from "@/app/api/_lib/http";

const HOUR = 60 * 60 * 1000;

/* "Send a message" on /contact. The page still opens WhatsApp after this succeeds. */
export const POST = handle("public", async (req) => {
  rateLimit(`contact:${clientIp(req)}`, 5, HOUR);
  const input = await body(req, contactInput);
  const msg = await insertContactMessage(input);

  const to = studioEmail();
  if (to)
    after(() =>
      sendEmail({
        to,
        replyTo: input.email,
        subject: `Website message: ${input.subject}`,
        html: [
          `<p><strong>${esc(input.name)}</strong> sent a message from the website.</p>`,
          `<p>Email: ${esc(input.email)}${input.phone ? `<br>Phone: ${esc(input.phone)}` : ""}<br>Subject: ${esc(input.subject)}</p>`,
          `<p style="white-space:pre-wrap">${esc(input.message)}</p>`,
        ].join(""),
      }),
    );

  return created({ id: msg.id });
});
