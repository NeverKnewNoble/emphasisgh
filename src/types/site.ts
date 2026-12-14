import type { ArtKind } from "./art";

/* ---------- Settings the admin can change, shown on the storefront ---------- */

/* Business contact details, used by the footer, contact page and checkout */
export interface ContactSettings {
  phone: string;
  altPhone: string;
  /* international format, digits only, for wa.me links */
  whatsapp: string;
  email: string;
  /* short address shown to customers, e.g. "East Legon, Accra" */
  location: string;
  /* one line per row */
  hours: string[];
  /* what Google Maps searches for: a street address, business name or Ghana Post GPS code */
  mapQuery: string;
}

/* A deal on the /sale page and in the home page "on sale" row */
export interface PromoDeal {
  id: string;
  name: string;
  /* product page the deal links to */
  href: string;
  art: ArtKind;
  color?: string;
  /* uploaded photo; the product drawing is shown when empty */
  image?: string;
  /* normal price; leave empty for offers that aren't a price cut */
  was?: number;
  now: number;
  /* custom offer line, e.g. "Buy 10, get 2 free"; "30% off" is worked out when empty */
  offer?: string;
  /* what the price buys, e.g. "100 cards, classic matte" */
  unit: string;
  active: boolean;
}

/* Title and end date of the current promotion */
export interface PromoPage {
  title: string;
  intro: string;
  /* ISO date the deals end; empty for no end date */
  endsOn: string;
}

/* A training course people can apply for on /training */
export interface TrainingSession {
  id: string;
  title: string;
  description: string;
  price: number;
  /* e.g. "6 weeks" */
  duration: string;
  /* when it runs, e.g. "Saturdays, 9am to 1pm, from 10 January 2027" */
  period: string;
  /* places left; leave empty to hide */
  seats?: number;
  open: boolean;
}

export type PhotoShape = "square" | "portrait" | "landscape";
export type PhotoFit = "contain" | "cover";

/* Size every product photo is fitted to when it is uploaded */
export interface PhotoDefaults {
  shape: PhotoShape;
  fit: PhotoFit;
}
