/* Ghana phone numbers. Stored as +233XXXXXXXXX so "024 123 4567" and "+233241234567" match. */

/* "024 123 4567", "0241234567", "241234567", "+233 24 123 4567" → "+233241234567"; null if it isn't a Ghana mobile */
export function normalisePhone(input: string): string | null {
  const d = input.replace(/[^\d+]/g, "");
  const local = d.startsWith("+233") ? d.slice(4) : d.startsWith("233") ? d.slice(3) : d.replace(/^0/, "");
  return /^[2-5]\d{8}$/.test(local) ? `+233${local}` : null;
}

/* "+233241234567" → "024 123 4567"; anything else is shown as stored */
export const displayPhone = (p: string) =>
  /^\+233\d{9}$/.test(p) ? `0${p.slice(4, 6)} ${p.slice(6, 9)} ${p.slice(9)}` : p;

/* "+233241234567" → "0241234567", the form the profile and sign-up phone fields take (pattern "0?[0-9]{9}") */
export const localPhone = (p: string) => (p.startsWith("+233") ? `0${p.slice(4)}` : p);
