import Link from "next/link";
import type { HeroImageBannerProps } from "@/types/home";

/* A picture-only hero slide. Computers show the wide picture filling the hero; phones show the tall
   picture if there is one, otherwise the whole wide picture centred so none of its words are cut off. */
export default function HeroImageBanner({ slide, label }: HeroImageBannerProps) {
  const alt = slide.alt?.trim() || label;
  // admin uploads are data URLs, so plain <img> instead of next/image
  const picture = (
    <picture className="hero-art absolute inset-0">
      {slide.mobileImage && <source media="(max-width: 1023px)" srcSet={slide.mobileImage} />}
      <img
        src={slide.image}
        alt={alt}
        className={`h-full w-full lg:object-cover ${slide.mobileImage ? "object-cover" : "object-contain"}`}
      />
    </picture>
  );

  return (
    <div className="relative h-full min-h-[min(110vw,34rem)] overflow-hidden bg-[#171719] lg:min-h-0">
      {slide.href ? (
        <Link
          href={slide.href}
          className="absolute inset-0 block outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-cyan"
        >
          {picture}
        </Link>
      ) : (
        picture
      )}
    </div>
  );
}
