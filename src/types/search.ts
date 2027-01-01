import type { ArtKind } from "./art";
import type { FavouriteItem } from "./favourites";

export type SearchSort = "best" | "price-low" | "price-high";

/* One product in the search index */
export interface SearchEntry {
  /* "category/item" */
  id: string;
  href: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  groupName: string;
  art: ArtKind;
  color?: string;
  /* main uploaded photo; the drawing shows without one */
  image?: string;
  /* starting price per unit */
  price: number;
  unitLabel: string;
  favourite: FavouriteItem;
}

export interface SearchResult extends SearchEntry {
  score: number;
}

/* A category whose name matches the search, shown above the products */
export interface SearchCategoryMatch {
  slug: string;
  name: string;
  art: ArtKind;
  color?: string;
  count: number;
}

export interface SearchFilter {
  slug: string;
  name: string;
  count: number;
}

/* What the page reads from the address bar */
export interface SearchQuery {
  q: string;
  category: string;
  sort: SearchSort;
}

export interface SearchOutcome {
  results: SearchResult[];
  /* results before the category filter, for the chip counts */
  total: number;
  filters: SearchFilter[];
  categories: SearchCategoryMatch[];
  /* nearest product names when nothing matches */
  suggestions: string[];
}

export type SearchPageParams = PageProps<"/search">["searchParams"];

export interface SearchContentProps {
  searchParams: SearchPageParams;
}

export interface SearchBoxProps {
  query: string;
}

export interface SearchResultCardProps {
  result: SearchResult;
}

export interface SearchToolbarProps {
  query: SearchQuery;
  filters: SearchFilter[];
  total: number;
}

export interface SearchLinkCategory {
  slug: string;
  name: string;
}

export interface StartSearchProps {
  popular: string[];
  categories: SearchLinkCategory[];
}

export interface NoSearchResultsProps {
  query: string;
  /* close spellings of what was typed */
  suggestions: string[];
  popular: string[];
  /* digits only, for the "ask us" link */
  whatsapp: string;
}

export interface SearchTermLinksProps {
  terms: string[];
}
