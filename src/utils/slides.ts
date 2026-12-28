import type { HeroImageSlide, HeroSlide } from "@/types/home";
import type { HeroSlideInput } from "@/types/services";

/* Home page slide helpers, shared by the slide tiles and the slide page */

export const slideName = (s: HeroSlide) => s.alt?.trim() || "Banner";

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
});
