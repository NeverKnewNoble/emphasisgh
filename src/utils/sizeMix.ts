/* Cart helpers for lines ordered in several sizes ("mix:s=2,m=20,l=5" under the size key).
   Safe on the server and in the browser: no product data is needed. */

import type { Selection } from "@/types/product";
import { isMixValue, MIX_PREFIX } from "./pricing";

/* the line's selection holds a split of sizes */
export const hasSizeMix = (selection: Selection | undefined) => Object.values(selection ?? {}).some(isMixValue);

/* [id, count] pairs of a split, or null when the value isn't one */
function splitOf(value: string | undefined): [string, number][] | null {
  if (!isMixValue(value)) return null;
  const out: [string, number][] = [];
  for (const part of value!.slice(MIX_PREFIX.length).split(",")) {
    const m = /^([^=,]+)=(\d{1,6})$/.exec(part);
    if (!m) return null;
    out.push([m[1], Number(m[2])]);
  }
  return out.length ? out : null;
}

/*
  The same line added twice, both split into sizes: each size's count is added up, e.g.
  "mix:s=2,m=5" + "mix:s=2,m=5" → "mix:s=4,m=10". Sizes keep the first line's order.
  Returns the new selection and its total, or null when either line has no split.
*/
export function addSizeMixes(a: Selection, b: Selection): { selection: Selection; total: number } | null {
  const key = Object.keys(a).find((k) => isMixValue(a[k]));
  if (!key) return null;
  const first = splitOf(a[key]);
  const second = splitOf(b[key]);
  if (!first || !second) return null;
  const counts = new Map(first);
  for (const [id, n] of second) counts.set(id, (counts.get(id) ?? 0) + n);
  const value = `${MIX_PREFIX}${[...counts].map(([id, n]) => `${id}=${n}`).join(",")}`;
  const total = [...counts.values()].reduce((s, n) => s + n, 0);
  return { selection: { ...a, [key]: value }, total };
}
