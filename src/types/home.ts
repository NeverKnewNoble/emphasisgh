import type { ArtKind } from "./art";
import type { ContactSettings, PhotoDefaults, PromoDeal, PromoPage, ReadyItem, TrainingSession } from "./site";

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

/* One slide in the home page hero: a banner picture the admin uploads, which carries its own words.
   The whole picture links somewhere when a link is set. */
export interface HeroImageSlide {
  id: string;
  kind: "image";
  /* wide picture for computers and tablets */
  image: string;
  /* tall picture for phones (the shape of a WhatsApp status); the wide one is used when empty */
  mobileImage?: string;
  /* what the picture says, read out by screen readers */
  alt?: string;
  href?: string;
  hidden?: boolean;
  /* optional text card shown on the picture (Vistaprint Pro style), only when `title` is set */
  /* small line above the heading, e.g. "Introducing EMFARSIS Pro" */
  kicker?: string;
  title?: string;
  body?: string;
  /* button label */
  cta?: string;
  /* where the button goes; falls back to `href` */
  ctaHref?: string;
  /* colours and alignment of the text card; missing values use the navy defaults */
  style?: HeroSlideStyle;
}

export type HeroSlideAlign = "left" | "center" | "right" | "justify";

/* How a banner's text card looks. Colours are "#rrggbb"; a missing one keeps the default:
   navy card, white heading, slightly faded white small line and text, white button with navy words. */
export interface HeroSlideStyle {
  cardColor?: string;
  kickerColor?: string;
  titleColor?: string;
  bodyColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  /* lines up the small line, heading, text and button; left when missing */
  align?: HeroSlideAlign;
}

export type HeroSlideColorKey = Exclude<keyof HeroSlideStyle, "align">;

export type HeroSlide = HeroImageSlide;

export interface HeroImageBannerProps {
  slide: HeroImageSlide;
  /* accessible name for the slide when it has no description */
  label: string;
}

export type SocialNetwork = "facebook" | "instagram" | "tiktok" | "x" | "youtube" | "linkedin" | "whatsapp";

export interface SocialLink {
  network: SocialNetwork;
  /* full address of the page; leave empty to hide the icon */
  url: string;
}

/* Home page and footer content the admin can change without a developer */
export interface SiteContent {
  heroSlides: HeroSlide[];
  socials: SocialLink[];
  contact: ContactSettings;
  promos: PromoDeal[];
  promoPage: PromoPage;
  training: TrainingSession[];
  photoDefaults: PhotoDefaults;
  readyItems: ReadyItem[];
}

export interface SocialIconsProps {
  /* "dark" for the footer, "light" for white pages */
  tone?: "dark" | "light";
  className?: string;
}

export interface SocialGlyphProps {
  network: SocialNetwork;
  size?: number;
}
