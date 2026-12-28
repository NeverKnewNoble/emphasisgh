/* Pure helpers for building email bodies (sending lives in app/api/_lib/email.ts) */

/* Escapes user text before it goes into an email body. */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* The plain EMFARSIS email frame: a heading, the body and the sign-off */
export const emailLayout = (title: string, body: string) =>
  `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111;max-width:520px">` +
  `<h1 style="font-size:22px">${title}</h1>${body}` +
  `<p style="color:#666;font-size:14px">EMFARSIS</p></div>`;

/* A button link with the raw URL under it for mail clients that hide buttons */
export const emailButton = (href: string, label: string) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">${label}</a></p>` +
  `<p style="font-size:14px;color:#666">Or paste this link into your browser:<br>${esc(href)}</p>`;
