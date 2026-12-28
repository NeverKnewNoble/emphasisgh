import type { SearchQuery, SearchSort } from "@/types/search";

/* Address-bar helpers for /search. The matching itself runs over the database in _lib/catalog.ts search(). */

const SORTS: SearchSort[] = ["best", "price-low", "price-high"];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/* Reads ?q=, ?category= and ?sort= safely */
export function readSearchQuery(params: Record<string, string | string[] | undefined>): SearchQuery {
  const sort = first(params.sort) as SearchSort;
  return {
    q: first(params.q).trim().slice(0, 80),
    category: first(params.category),
    sort: SORTS.includes(sort) ? sort : "best",
  };
}

/* Builds a /search link, keeping only the values that are set */
export function searchHref(q: SearchQuery, change: Partial<SearchQuery> = {}) {
  const next = { ...q, ...change };
  const p = new URLSearchParams();
  if (next.q) p.set("q", next.q);
  if (next.category) p.set("category", next.category);
  if (next.sort !== "best") p.set("sort", next.sort);
  const s = p.toString();
  return s ? `/search?${s}` : "/search";
}
