import type { CSSProperties } from "react";
import type { HeroImageSlide, HeroSlide, HeroSlideAlign, HeroSlideColorKey, HeroSlidePart, HeroSlideStyle } from "@/types/home";
import type { HeroSlideInput } from "@/types/services";

/* Home page slide helpers, shared by the slide tiles and the slide page */

/* the heading names a banner with a text card; otherwise its description does */
export const slideName = (s: HeroSlide) => s.title?.trim() || s.alt?.trim() || "Banner";

export const slideKindLabel = (_s: HeroSlide) => "Banner";

/* a banner starts empty; it can't be saved until it has its wide picture */
export const blankPicture = (): HeroImageSlide => ({ id: "new-slide", kind: "image", image: "", href: "" });

/* A slide as the API body (HeroSlideInput); empty optional fields are sent as null so a PATCH clears them */
export const toSlideInput = (s: HeroSlide): HeroSlideInput => ({
  kind: "image",
  image: s.image,
  mobileImage: s.mobileImage ?? null,
  alt: s.alt ?? null,
  href: s.href ?? null,
  hidden: !!s.hidden,
  kicker: s.kicker ?? null,
  title: s.title ?? null,
  body: s.body ?? null,
  cta: s.cta ?? null,
  ctaHref: s.ctaHref ?? null,
  style: s.style ?? null,
});

/* ---------- text card look (home page banner and the admin preview) ---------- */

/* the card's default colours, used when the admin hasn't picked one */
export const SLIDE_DEFAULTS: Record<HeroSlideColorKey, string> = {
  cardColor: "#0b1f3a",
  kickerColor: "rgba(255,255,255,0.75)",
  titleColor: "#ffffff",
  bodyColor: "rgba(255,255,255,0.8)",
  buttonColor: "#ffffff",
  buttonTextColor: "#0b1f3a",
  fillColor: "#ffffff",
};

/* The card's colours as CSS variables, read by classes such as bg-(--card) and text-(--title) */
export const slideCardVars = (style?: HeroSlideStyle | null) =>
  ({
    "--card": style?.cardColor || SLIDE_DEFAULTS.cardColor,
    "--kicker": style?.kickerColor || SLIDE_DEFAULTS.kickerColor,
    "--title": style?.titleColor || SLIDE_DEFAULTS.titleColor,
    "--body": style?.bodyColor || SLIDE_DEFAULTS.bodyColor,
    "--button": style?.buttonColor || SLIDE_DEFAULTS.buttonColor,
    "--button-text": style?.buttonTextColor || SLIDE_DEFAULTS.buttonTextColor,
  }) as CSSProperties;

/* How a banner picture sits in its frame. A banner saved before these settings existed fills and crops. */
export const slidePicture = (style: HeroSlideStyle | null | undefined, which: "wide" | "phone") => ({
  fit: (which === "wide" ? style?.imageFit : style?.mobileImageFit) ?? "cover",
  position: (which === "wide" ? style?.imagePosition : style?.mobileImagePosition) ?? "50% 50%",
  fill: style?.fillColor || SLIDE_DEFAULTS.fillColor,
});

/* true when the admin picked the button's colours, so the hover stops swapping to cyan */
export const customButton = (style?: HeroSlideStyle | null) => !!(style?.buttonColor || style?.buttonTextColor);

/* text-align for the words and where the button sits (`self`); justify keeps the button on the left */
export const SLIDE_ALIGN: Record<HeroSlideAlign, { text: string; self: string }> = {
  left: { text: "text-left", self: "self-start" },
  center: { text: "text-center", self: "self-center" },
  right: { text: "text-right", self: "self-end" },
  justify: { text: "text-justify", self: "self-start" },
};

/* How one part lines up: its own choice, else the card's older single alignment, else left */
export const partAlignValue = (style: HeroSlideStyle | null | undefined, part: HeroSlidePart): HeroSlideAlign =>
  style?.[`${part}Align`] ?? style?.align ?? "left";

export const partAlign = (style: HeroSlideStyle | null | undefined, part: HeroSlidePart) => SLIDE_ALIGN[partAlignValue(style, part)];

/* the button sits under the text, so it lines up with it */
export const buttonAlign = (style?: HeroSlideStyle | null) => partAlign(style, "body").self;
