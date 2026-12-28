/* Ghana cedi price, e.g. formatCedi(1250) → "GH₵ 1,250" */
export const formatCedi = (amount: number) =>
  `GH₵ ${amount.toLocaleString("en-GH", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;

/* Price after a fractional discount, rounded to the nearest cedi */
export const discounted = (price: number, discount: number) => Math.round(price * (1 - discount));

/* "1 shirt", "250 cards" */
export const pluralise = (count: number, unit: string) =>
  `${count.toLocaleString("en-GH")} ${count === 1 ? unit : unit.endsWith("x") ? `${unit}es` : `${unit}s`}`;

/* "2026-11-28" → "28 Nov 2026" (fixed time zone so server and browser agree) */
export const formatDate = (iso: string, withYear = true) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

/* Web-address form of a name: "Bags & Totes" → "bags-and-totes" */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/* money field: empty stays undefined so "no normal price" is possible; never below 0 */
export const toNumber = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v)));

/* File size for people, e.g. "2.4 MB" or "340 KB" */
export const fileSizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
