import "server-only";

/*
  Sends an email through Resend's HTTP API. With no RESEND_API_KEY (local dev)
  it logs the message instead, so flows like password reset still work.
  Never throws: a failed email must not fail the request that triggered it.
  Call it inside after() from next/server when the response shouldn't wait.
*/
export async function sendEmail(msg: { to: string | string[]; subject: string; html: string; replyTo?: string }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "EMFARSIS <onboarding@resend.dev>";
  if (!key) {
    console.info("[email:dev]", { to: msg.to, subject: msg.subject });
    return { ok: true as const, dev: true };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: msg.to, subject: msg.subject, html: msg.html, reply_to: msg.replyTo }),
    });
    if (!res.ok) console.error("[email] Resend refused", res.status, await res.text().catch(() => ""));
    return { ok: res.ok };
  } catch (err) {
    console.error("[email] send failed", err);
    return { ok: false };
  }
}

/* The studio inbox for contact and training notifications. */
export const studioEmail = () => process.env.STUDIO_EMAIL;

/* Absolute site URL for links in emails and Paystack callbacks. */
export const appUrl = (path = "") => `${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}${path}`;
