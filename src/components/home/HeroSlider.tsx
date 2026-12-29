"use client";

import { useEffect, useRef, useState } from "react";
import { useSiteContent } from "@/hooks/useSiteContent";
import HeroComingSoon from "@/components/empty-state/HeroComingSoon";
import HeroImageBanner from "./HeroImageBanner";

const SLIDE_SECONDS = 7;
const DESKTOP = "(min-width: 1024px)";

/* light round buttons under the cards on phones, dark glass ones over the picture on computers */
const control =
  "grid cursor-pointer place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink lg:border-white/25 lg:bg-black/30 lg:text-white lg:backdrop-blur-sm lg:hover:border-white lg:hover:bg-black/50 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* The home page hero as a slide banner. Slides come from the site content the admin edits.
   Phones (below lg): a row of rounded cards you swipe, the next one peeking at the side, dots underneath.
   Computers: one slide at a time filling the hero, fading between slides, with arrows and dots.
   The progress bar on the current dot is the timer: when its animation ends, the next slide shows.
   It stops while the pointer, a finger or keyboard focus is in the hero, and never runs with reduced motion.
   With one slide there is no timer, arrows or dots. */
export default function HeroSlider() {
  // only the banners the admin uploaded; one saved without a picture is skipped
  const slides = useSiteContent().heroSlides.filter((s) => !s.hidden && !!s.image);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const touchX = useRef<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);

  const count = slides.length;
  const index = count ? current % count : 0;
  const go = (i: number) => setCurrent((i + count) % count);
  const holding = paused || hovered || touching || focused;

  /* phones: bring the current card into place (after a dot, the timer or an arrow).
     After a swipe the row is already there, so nothing moves. */
  useEffect(() => {
    const el = track.current;
    const card = el?.children[index] as HTMLElement | undefined;
    if (!el || !card || window.matchMedia(DESKTOP).matches) return;
    const first = el.children[0] as HTMLElement;
    const left = Math.min(card.offsetLeft - first.offsetLeft, el.scrollWidth - el.clientWidth);
    if (Math.abs(el.scrollLeft - left) < 4) return;
    el.scrollTo({ left, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [index]);

  useEffect(() => () => clearTimeout(settle.current), []);

  /* phones: once a swipe settles, the card at the start of the row is the current one */
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = track.current;
      if (!el || el.children.length < 2 || window.matchMedia(DESKTOP).matches) return;
      const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
      const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      const near = atEnd ? count - 1 : Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step)));
      setCurrent(near);
    }, 120);
  };

  /* no banner showing yet: keep the space with a "coming soon" message (and an "add a banner" note for staff) */
  if (!count) return <HeroComingSoon />;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative isolate bg-white pt-3 sm:pt-4 lg:bg-[#171719] lg:pt-0 lg:text-white"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      onTouchStart={(e) => {
        setTouching(true);
        touchX.current = e.touches[0].clientX;
      }}
      onTouchCancel={() => setTouching(false)}
      onTouchEnd={(e) => {
        setTouching(false);
        // phones scroll the row natively; only the computer layout (e.g. a tablet held wide) needs the swipe
        if (touchX.current === null || count < 2 || !window.matchMedia(DESKTOP).matches) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <h1 className="sr-only">EMFARSIS: printing, branding and design in Accra</h1>

      {/* phones: a sideways row of cards that snaps to each one; computers: the slides stacked in one cell */}
      <div
        ref={track}
        onScroll={onScroll}
        className="no-scrollbar relative flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 sm:scroll-px-5 sm:px-5 lg:grid lg:h-[clamp(16rem,30vw,26rem)] lg:snap-none lg:gap-0 lg:overflow-visible lg:px-0"
      >
        {slides.map((slide, i) => {
          const active = i === index;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={slide.alt?.trim() || slide.title?.trim() || `Slide ${i + 1} of ${count}`}
              inert={!active}
              data-active={active}
              className={`hero-slide shrink-0 snap-start ${count > 1 ? "w-[88%] sm:w-[80%]" : "w-full"} lg:col-start-1 lg:row-start-1 lg:h-full lg:w-auto lg:transition-opacity lg:duration-700 lg:ease-out lg:motion-reduce:transition-none ${
                active ? "lg:z-10 lg:opacity-100" : "lg:pointer-events-none lg:opacity-0"
              }`}
            >
              <HeroImageBanner slide={slide} label={`Slide ${i + 1} of ${count}`} />
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className="relative z-20 mx-auto flex max-w-360 items-center justify-center gap-2 px-4 pt-2 pb-4 lg:absolute lg:inset-x-0 lg:bottom-8 lg:justify-end lg:gap-3 lg:px-10 lg:pt-0 lg:pb-0">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play slides" : "Pause slides"}
            className={`${control} size-11 motion-reduce:hidden`}
          >
            <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
            </svg>
          </button>

          <ul className="flex items-center gap-0.5 lg:gap-2" aria-label="Choose a slide">
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Slide ${i + 1} of ${count}`}
                  aria-current={i === index ? "true" : undefined}
                  className="group grid h-11 cursor-pointer place-items-center px-1 outline-none"
                >
                  {/* a small dot, the current one a wider pill that fills as the timer runs */}
                  <span
                    className={`relative block h-2 overflow-hidden rounded-full bg-ink/15 transition-[width] duration-300 group-hover:bg-ink/30 group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-cyan lg:h-1.5 lg:bg-white/30 lg:group-hover:bg-white/50 ${
                      i === index ? "w-6 lg:w-12" : "w-2 lg:w-6"
                    }`}
                  >
                    {i === index && (
                      <span
                        key={s.id}
                        className="hero-progress absolute inset-0 origin-left rounded-full bg-orange"
                        style={{ animationDuration: `${SLIDE_SECONDS}s`, animationPlayState: holding ? "paused" : "running" }}
                        onAnimationEnd={() => go(index + 1)}
                      />
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* phones swipe, so the arrows are for computers */}
          <div className="ml-2 hidden gap-2 lg:flex">
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className={`${control} size-11`}>
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className={`${control} size-11`}>
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div aria-hidden className="h-4 lg:hidden" />
      )}
    </section>
  );
}
