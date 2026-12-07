import type { ArtKind } from "./art";

/* Where the chest print sits on the hero photo, as fractions of the photo's width and height */
export interface HeroPrintArea {
  /* centre of the print, across */
  x: number;
  /* top edge of the print, down */
  y: number;
  /* print width as a share of the photo width */
  width: number;
}

export interface HeroContent {
  title: string;
  body: string;
  /* short facts: turnaround, delivery, payment */
  facts: string[];
  photo: {
    src: string;
    alt: string;
    /* intrinsic size, for the aspect ratio */
    width: number;
    height: number;
    /* centre of the shirt across the photo, used to place it on screen */
    shirtX: number;
    print: HeroPrintArea;
  };
  /* artwork printed on the shirt until someone tries their own, stacked top to bottom;
     scale is each piece's width as a share of the print width */
  logo: { src: string; scale: number }[];
  /* where "Order printed T-shirts" goes */
  orderHref: string;
}

export interface HeroShowcaseProps {
  content: HeroContent;
}

export type FinishEffect = "gloss" | "foil" | "spot" | "kraft" | "linen";

/* A business card finish in the "Business cards by finish" row */
export interface Finish {
  slug: string;
  name: string;
  detail: string;
  /* price for 100 cards before the sale discount */
  was: number;
  front: string;
  back: string;
  text: string;
  /* extra layer on the front card that sells the finish: sheen, foil, texture */
  effect?: FinishEffect;
  rounded?: boolean;
}

export interface CardRenderProps {
  f: Finish;
}

export type PromoArt = "tees" | "mugs";

export interface Promo {
  id: string;
  kicker: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  tone: string;
  art: PromoArt;
}

export interface Bestseller {
  name: string;
  href: string;
  art: ArtKind;
  color?: string;
  was?: number;
  now: number;
  unit: string;
  offer: string;
}

/* Tile in the home page "Shop by category" row */
export interface CategoryTile {
  label: string;
  href: string;
  art: ArtKind;
  color?: string;
  tone?: string;
}

/* A printed proof scattered across the auth page brand panel */
export interface Proof {
  art: ArtKind;
  color?: string;
  tone: string;
  className: string;
}
