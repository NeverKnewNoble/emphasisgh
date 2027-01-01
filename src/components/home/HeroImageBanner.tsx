import Link from "next/link";
import type { CSSProperties } from "react";
import type { HeroImageBannerProps } from "@/types/home";
import { buttonAlign, customButton, partAlign, slideCardVars, slidePicture } from "@/utils/slides";

/* the card's colour (navy unless the admin picked one), set as --card by slideCardVars */
const CARD = "bg-(--card)";

/* Computers: the card sits over a fixed-height hero, so the more words it holds the smaller its type,
   tighter its spacing and wider the card, until it fits; scrolling inside the card is only the last resort.
   A line break counts as roughly half a line of words. */
const FIT = {
  roomy: {
    card: "lg:w-[min(30rem,44%)] lg:px-8 lg:pt-7 lg:pb-9",
    title: "lg:text-[clamp(1.36rem,1.95vw,1.91rem)]",
    body: "lg:text-[15px] lg:leading-relaxed",
    button: "lg:mt-5 lg:px-6 lg:py-3 lg:text-[15px]",
  },
  snug: {
    card: "lg:w-[min(34rem,46%)] lg:px-7 lg:pt-6 lg:pb-7",
    title: "lg:text-[clamp(1.2rem,1.55vw,1.55rem)]",
    body: "lg:text-[14px] lg:leading-normal",
    button: "lg:mt-4 lg:px-5 lg:py-2.5 lg:text-[14px]",
  },
  tight: {
    card: "lg:w-[min(38rem,50%)] lg:px-6 lg:pt-5 lg:pb-6",
    title: "lg:text-[clamp(1.08rem,1.3vw,1.3rem)]",
    body: "lg:text-[13px] lg:leading-snug",
    button: "lg:mt-3 lg:px-5 lg:py-2 lg:text-[13px]",
  },
} as const;

function fitFor(...texts: (string | undefined)[]) {
  const words = texts.reduce((n, t) => n + (t?.length ?? 0) + (t?.split("\n").length ?? 1) * 30 - 30, 0);
  return words <= 170 ? FIT.roomy : words <= 300 ? FIT.snug : FIT.tight;
}

const linkFocus = "outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-cyan";

/* One hero slide. Phones: a rounded card with a square picture (or the wide picture in a wide frame when there
   is no phone one), with the text block under it.
   Computers: the wide picture sits in the full-width hero, with the text card over its left side.
   Each picture fits its frame the way the admin chose: all of it, or filled and cropped.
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
  const fit = fitFor(kicker, title, body);
  // a picked button colour keeps its look on hover (a slight fade) instead of turning cyan
  const buttonHover = customButton(slide.style) ? "hover:opacity-90" : "hover:bg-cyan hover:text-white";

  // one <img> shows either picture, so each one's fit and position are CSS variables picked by screen width
  const wide = slidePicture(slide.style, "wide");
  const phone = slide.mobileImage ? slidePicture(slide.style, "phone") : wide;
  const pictureStyle = {
    "--wide-fit": wide.fit,
    "--wide-at": wide.position,
    "--phone-fit": phone.fit,
    "--phone-at": phone.position,
    // only a picture shown whole leaves space to colour
    backgroundColor: wide.fit === "contain" || phone.fit === "contain" ? wide.fill : undefined,
  } as CSSProperties;

  // pictures come from the admin's uploads, so plain <img> instead of next/image
  const picture = (
    <picture className="hero-art absolute inset-0">
      {slide.mobileImage && <source media="(max-width: 1023px)" srcSet={slide.mobileImage} />}
      <img
        src={slide.image}
        alt={alt}
        style={pictureStyle}
        className="h-full w-full [object-fit:var(--phone-fit)] [object-position:var(--phone-at)] lg:[object-fit:var(--wide-fit)] lg:[object-position:var(--wide-at)]"
      />
    </picture>
  );

  return (
    <div
      style={title ? slideCardVars(slide.style) : undefined}
      className={`flex h-full flex-col overflow-hidden rounded-2xl lg:relative lg:block lg:rounded-none ${
        title ? CARD : "bg-paper"
      } lg:bg-[#171719]`}
    >
      {/* phones: a square frame for the phone picture, 1920:720 for the wide one. Computers: the whole hero */}
      <div
        className={`relative shrink-0 ${slide.mobileImage ? "aspect-square" : "aspect-1920/720"} lg:absolute lg:inset-0 lg:aspect-auto`}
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
          {/* phones: the card grows under the picture. Computers: it sits over the picture in the
              fixed-height hero, so long words scroll inside the card. With noCard the words keep that place
              on computers, but straight on the picture */}
          <div
            className={`flex w-full flex-col px-5 pt-5 pb-7 text-(--title) wrap-break-word lg:pointer-events-auto lg:max-h-[calc(100%-2rem)] ${fit.card} lg:overflow-y-auto lg:overscroll-contain lg:rounded-2xl lg:[scrollbar-color:color-mix(in_srgb,currentColor_35%,transparent)_transparent] lg:scrollbar-thin ${CARD} ${
              slide.style?.noCard ? "lg:bg-transparent" : "lg:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.6)]"
            }`}
          >
            {kicker && <p className={`w-full text-[12px] font-semibold tracking-wide text-(--kicker) uppercase lg:text-[13px] ${partAlign(slide.style, "kicker").text}`}>{kicker}</p>}
            <h2 className={`mt-1.5 w-full font-display text-[clamp(1.06rem,3.82vw,1.36rem)] leading-tight font-bold tracking-[-0.01em] text-balance ${partAlign(slide.style, "title").text} ${fit.title}`}>
              {title}
            </h2>
            {body && <p className={`mt-2 w-full text-[14px] leading-relaxed whitespace-pre-line text-(--body) ${partAlign(slide.style, "body").text} ${fit.body}`}>{body}</p>}
            {button && buttonHref && (
              <Link
                href={buttonHref}
                className={`mt-4 mb-1 inline-flex shrink-0 ${buttonAlign(slide.style)} cursor-pointer items-center gap-2 rounded-full bg-(--button) px-5 py-2.5 text-left text-[14px] font-semibold text-(--button-text) transition-[background-color,color,opacity] ${buttonHover} outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--title) ${fit.button}`}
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
