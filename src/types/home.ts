import type { ArtKind } from "./art";
import type { ContactSettings, PhotoDefaults, PromoDeal, PromoPage, ReadyItem, TrainingSession } from "./site";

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
  titleId: string;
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

/* One slide in the home page hero. The first slide is normally the shirt showcase;
   the others are banners the admin can add, edit, reorder and hide. */
export interface HeroBannerSlide {
  id: string;
  kind: "banner";
  /* small line above the title, e.g. "Deals" */
  kicker?: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  /* uploaded photo; when empty the product drawing below is shown */
  image?: string;
  art?: ArtKind;
  color?: string;
  /* accent colour behind the picture */
  accent: "cyan" | "orange" | "ink";
  hidden?: boolean;
}

export interface HeroShowcaseSlide {
  id: string;
  kind: "showcase";
  hidden?: boolean;
}

/* A slide that is only a picture: the design already carries its own words.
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
}

export type HeroSlide = HeroShowcaseSlide | HeroBannerSlide | HeroImageSlide;

export interface HeroSliderProps {
  showcase: HeroContent;
}

export interface HeroImageBannerProps {
  slide: HeroImageSlide;
  /* accessible name for the slide when it has no description */
  label: string;
}

export interface HeroBannerProps {
  slide: HeroBannerSlide;
  titleId: string;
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
