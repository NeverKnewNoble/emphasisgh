import type { SearchEntry, SearchOutcome, SearchQuery, SearchResult, SearchSort } from "@/types/search";
import { startingPrice, toFavourite } from "./product";
import type { Category } from "@/types/catalog";
import { CATEGORIES, NAV_CATEGORIES, PRODUCT_OVERRIDES, PRODUCT_TEMPLATES, SEARCH_SYNONYMS } from "./sampleData";

const SORTS: SearchSort[] = ["best", "price-low", "price-high"];

/* Lower case, no punctuation, simple singular: "T-Shirts" → "tshirt" */
const stem = (word: string) => {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  return w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
};

const words = (text: string) =>
  text
    .replace(/&/g, " ")
    .split(/\s+/)
    .map(stem)
    .filter(Boolean);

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

/* Everything a category is known by: its name, page title, address and navbar label */
const categoryText = (cat: Category) =>
  `${cat.name} ${cat.title} ${cat.slug.replace(/-/g, " ")} ${NAV_CATEGORIES.find((n) => n.href === `/shop/${cat.slug}`)?.label ?? ""}`;

/* Every product once, with the text we match against */
function buildIndex() {
  const seen = new Set<string>();
  const index: (SearchEntry & { nameWords: string[]; otherWords: string[] })[] = [];
  for (const cat of CATEGORIES) {
    for (const group of cat.groups) {
      for (const item of group.items) {
        const id = `${cat.slug}/${item.slug}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const name = PRODUCT_OVERRIDES[id]?.name ?? item.name;
        const unitLabel = PRODUCT_OVERRIDES[id]?.unitLabel ?? PRODUCT_TEMPLATES[cat.slug]?.unitLabel ?? "item";
        index.push({
          id,
          href: `/shop/${id}`,
          name,
          categorySlug: cat.slug,
          categoryName: cat.name,
          groupName: group.name,
          art: item.art,
          color: item.color,
          price: startingPrice(cat.slug, item.slug),
          unitLabel,
          favourite: toFavourite(cat, item),
          nameWords: words(`${name} ${item.name}`),
          otherWords: words(`${group.name} ${categoryText(cat)}`),
        });
      }
    }
  }
  return index;
}

let INDEX: ReturnType<typeof buildIndex> | null = null;
const getIndex = () => (INDEX ??= buildIndex());

/* A search word matches a product word when one starts with the other, e.g. "flyer" and "flyers", "biz" never */
const hit = (term: string, list: string[]) => list.some((w) => w === term || (term.length >= 3 && w.startsWith(term)));

/* Each search word, plus the words it commonly stands for ("tee" → "tshirt") */
const expand = (term: string) => [term, ...(SEARCH_SYNONYMS[term] ?? []).map(stem)];

function score(entry: ReturnType<typeof buildIndex>[number], terms: string[], phrase: string) {
  let total = 0;
  for (const term of terms) {
    const options = expand(term);
    if (options.some((t) => hit(t, entry.nameWords))) total += 10;
    else if (options.some((t) => hit(t, entry.otherWords))) total += 4;
    else return 0; // every word has to match somewhere
  }
  const name = words(entry.name).join(" ");
  if (name === phrase) total += 30;
  else if (name.startsWith(phrase)) total += 12;
  return total;
}

/* Edit distance, for "did you mean" when nothing matches */
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}

export function searchProducts(query: SearchQuery): SearchOutcome {
  const terms = words(query.q);
  const empty: SearchOutcome = { results: [], total: 0, filters: [], categories: [], suggestions: [] };
  if (terms.length === 0) return empty;
  const phrase = terms.join(" ");

  const scored = getIndex()
    .map((entry) => ({ entry, score: score(entry, terms, phrase) }))
    .filter((r) => r.score > 0);
  // when some products have every word in their name, leave out ones that only matched by category ("mugs" shouldn't list calendars)
  const byName = terms.length * 10;
  const strong = scored.some((r) => r.score >= byName);
  const matched: SearchResult[] = scored
    .filter((r) => !strong || r.score >= byName)
    .map(({ entry: { nameWords: _n, otherWords: _o, ...entry }, score }) => ({ ...entry, score }));

  if (matched.length === 0) {
    // closest product names to the longest search word
    const term = [...terms].sort((a, b) => b.length - a.length)[0];
    const names = new Map<string, number>();
    for (const e of getIndex()) {
      const best = Math.min(...e.nameWords.map((w) => distance(term, w)));
      if (best <= Math.max(1, Math.floor(term.length / 3))) names.set(e.name, Math.min(names.get(e.name) ?? 99, best));
    }
    const suggestions = [...names].sort((a, b) => a[1] - b[1]).slice(0, 4).map(([n]) => n);
    return { ...empty, suggestions };
  }

  const filters = CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, count: matched.filter((r) => r.categorySlug === c.slug).length })).filter(
    (f) => f.count > 0,
  );

  // categories whose own name matches, so "apparel" offers the whole category too
  const categories = CATEGORIES.filter((c) => terms.every((t) => expand(t).some((x) => hit(x, words(categoryText(c)))))).map((c) => ({
    slug: c.slug,
    name: c.name,
    art: c.highlights[0]?.art ?? c.groups[0].items[0].art,
    color: c.highlights[0]?.color,
    count: new Set(c.groups.flatMap((g) => g.items.map((i) => i.slug))).size,
  }));

  const inCategory = filters.some((f) => f.slug === query.category) ? matched.filter((r) => r.categorySlug === query.category) : matched;
  const sorted = [...inCategory].sort((a, b) =>
    query.sort === "price-low" ? a.price - b.price : query.sort === "price-high" ? b.price - a.price : b.score - a.score || a.price - b.price,
  );

  return { results: sorted, total: matched.length, filters, categories, suggestions: [] };
}
