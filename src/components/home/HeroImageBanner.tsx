import Link from "next/link";
import type { HeroImageBannerProps } from "@/types/home";

/* the navy of the text card, the same as the admin preview */
const NAVY = "bg-[#0b1f3a]";

const linkFocus = "outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-cyan";

/* One hero slide. Phones: a rounded card that follows the picture's shape (the tall picture if there is one,
   capped at 4:5, otherwise the whole wide picture), with the text block under it.
   Computers: the wide picture fills the hero, with the text card over its left side.
   Without a text card button the whole picture is the link (a button and a picture link never nest). */
export default function HeroImageBanner({ slide, label }: HeroImageBannerProps) {
  const title = slide.title?.trim();
  const kicker = slide.kicker?.trim();
  const body = slide.body?.trim();
  const cta = slide.cta?.trim();
  // the button has its own link, or uses the banner's; with a button the picture isn't a link too
  const buttonHref = slide.ctaHref?.trim() || slide.href;
  const button = Boolean(title && cta && buttonHref);
  // with a heading the words are real text, so the picture itself is decoration
  const alt = title ? "" : slide.alt?.trim() || label;

  // admin uploads are data URLs, so plain <img> instead of next/image
  const picture = (
    <picture className="hero-art absolute inset-0">
      {slide.mobileImage && <source media="(max-width: 1023px)" srcSet={slide.mobileImage} />}
      <img src={slide.image} alt={alt} className="h-full w-full object-cover" />
    </picture>
  );

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-2xl lg:relative lg:block lg:rounded-none ${
        title ? NAVY : "bg-paper"
      } lg:bg-[#171719]`}
    >
      {/* the picture: 1920×720 wide or the tall phone picture, cropped no taller than 4:5 */}
      <div
        className={`relative shrink-0 ${slide.mobileImage ? "aspect-4/5" : "aspect-[1920/720]"} lg:absolute lg:inset-0 lg:aspect-auto`}
      >
        {slide.href && !button ? (
          <Link href={slide.href} aria-label={slide.alt?.trim() || title || label} className={`absolute inset-0 block rounded-2xl lg:rounded-none ${linkFocus}`}>
            {picture}
          </Link>
        ) : (
          picture
        )}
      </div>

      {title && (
        <div className="relative flex flex-1 items-center lg:pointer-events-none lg:absolute lg:inset-0 lg:mx-auto lg:max-w-360 lg:px-10">
          <div
            className={`flex w-full flex-col items-start px-5 py-5 text-white lg:pointer-events-auto lg:w-[min(30rem,44%)] lg:rounded-2xl lg:px-8 lg:py-7 lg:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.6)] ${NAVY}`}
          >
            {kicker && <p className="text-[12px] font-semibold tracking-wide text-white/75 uppercase lg:text-[13px]">{kicker}</p>}
            <h2 className="mt-1.5 font-display text-[clamp(1.06rem,3.82vw,1.36rem)] leading-tight font-bold tracking-[-0.01em] text-balance lg:text-[clamp(1.36rem,1.95vw,1.91rem)]">
              {title}
            </h2>
            {body && <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-white/80 lg:text-[15px]">{body}</p>}
            {button && buttonHref && (
              <Link
                href={buttonHref}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-[#0b1f3a] transition-colors hover:bg-cyan hover:text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:mt-5 lg:px-6 lg:py-3 lg:text-[15px]"
              >
                {cta}
                <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
