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
