import type { ReactNode } from "react";

export type EmptyTone = "cyan" | "orange" | "paper";

export interface EmptyStateProps {
  /* drawing above the heading */
  art: ReactNode;
  title: string;
  body: ReactNode;
  /* buttons under the text */
  actions?: ReactNode;
  tone?: EmptyTone;
  /* heading level: h1 when the empty state is the whole page */
  as?: "h1" | "h2";
  /* extra content under the actions, e.g. help cards */
  children?: ReactNode;
  /* "compact" for empty panels inside the admin */
  size?: "page" | "compact";
}

export interface SignedOutProps {
  /* what the person is trying to see, e.g. "your orders" */
  what: string;
  /* why signing in helps */
  reason: string;
}

export interface EmptyFavouritesProps {
  signedIn: boolean;
}

export interface EmptyHelpProps {
  whatsapp: string;
}

export interface NoResultsProps {
  /* e.g. "orders" */
  what: string;
  onClear: () => void;
}

export interface AdminEmptyProps {
  /* optional primary action, e.g. opening the "add" form */
  onAdd?: () => void;
}

/* An admin item page opened for an item that no longer exists */
export interface ItemNotFoundProps {
  back: { href: string; label: string };
  /* the heading, e.g. "This deal wasn't found" */
  title: string;
  /* the link back to the list; defaults to back.label */
  linkLabel?: string;
}
