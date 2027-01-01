import type { ReactNode } from "react";

/* Every product illustration available to catalogue cards and promo tiles */
export type ArtKind =
  | "tee"
  | "tank"
  | "polo"
  | "hoodie"
  | "jacket"
  | "shirt"
  | "shorts"
  | "apron"
  | "cap"
  | "beanie"
  | "visor"
  | "tote"
  | "drawstring"
  | "backpack"
  | "laptop-bag"
  | "duffel"
  | "mug"
  | "bottle"
  | "cards"
  | "letterhead"
  | "envelope"
  | "notepad"
  | "id-card"
  | "flyers"
  | "brochure"
  | "booklet"
  | "poster"
  | "rollup"
  | "banner"
  | "sign"
  | "stickers"
  | "label-roll"
  | "pen"
  | "lanyard"
  | "umbrella"
  | "calendar"
  | "frame"
  | "wristband"
  | "deals"
  | "promo-items"
  | "logo"
  | "social"
  | "web";

export interface ProductArtProps {
  kind: ArtKind;
  color?: string;
}

/* A product's photo, with its drawing as the stand-in */
export interface ProductPictureProps extends ProductArtProps {
  src?: string;
  /* how wide the picture shows, e.g. "8rem" (the img sizes attribute) */
  sizes: string;
  alt?: string;
  /* space around the drawing; photos fill the frame */
  artPadding?: string;
  /* show the whole photo at full quality instead of filling the frame */
  whole?: boolean;
  /* load straight away, for a photo at the top of the page */
  eager?: boolean;
}

/* One view in the product page gallery: the sticker preview, an uploaded photo, the video, or the drawing */
export interface GalleryView {
  /* background class */
  tone: string;
  zoom: number;
  label: string;
  photo?: string;
  video?: string;
}

/* Product colour for a single illustration */
export interface ColorProps {
  c: string;
}

export interface HoodieProps extends ColorProps {
  /* zip-up jacket version with no hood strings or pocket */
  zip?: boolean;
}

export interface CapProps extends ColorProps {
  /* brim and band only */
  visor?: boolean;
}

export interface SceneProps {
  children: ReactNode;
}

export interface MarkProps {
  x: number;
  y: number;
  w: number;
}

export interface PrintProps extends MarkProps {
  color: string;
}

export interface TeeProps {
  fill: string;
  print?: "mark" | "type";
  x: number;
  rotate?: number;
  scale?: number;
}

export interface MugProps {
  x: number;
  y: number;
  body: string;
  scale?: number;
  children?: ReactNode;
}

export interface TeeArtProps {
  fill?: string;
}

export interface MugArtProps {
  body?: string;
}
