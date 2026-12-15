"use client";

import { useRef, useState } from "react";
import { useSiteContent } from "@/hooks/useSiteContent";
import type { HeroSliderProps } from "@/types/home";
import HeroBanner from "./HeroBanner";
import HeroImageBanner from "./HeroImageBanner";
import HeroShowcase from "./HeroShowcase";

const SLIDE_SECONDS = 7;

const control =
  "grid size-11 place-items-center rounded-full border border-white/25 bg-black/30 text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-black/50 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

/* The home page hero as a slide banner. Slides come from the site content the admin edits.
   Every slide stays mounted so a logo tried on the shirt is still there when it comes back round.
   The progress bar on the current dot is the timer: when its animation ends, the next slide shows.
   It stops while the pointer or keyboard focus is in the hero, and never runs with reduced motion. */
export default function HeroSlider({ showcase }: HeroSliderProps) {
  const slides = useSiteContent().heroSlides.filter((s) => !s.hidden);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const touchX = useRef<number | null>(null);

  const count = slides.length;
  const index = count ? current % count : 0;
  const go = (i: number) => setCurrent((i + count) % count);
  const holding = paused || hovered || focused;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative isolate bg-[#171719] text-white"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null || count < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <h1 className="sr-only">EMFARSIS: printing, branding and design in Accra</h1>

      <div className="grid lg:h-[clamp(28rem,calc(100svh-15rem),38rem)]">
        {slides.map((slide, i) => {
          const active = i === index;
          const titleId = `hero-slide-${slide.id}`;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-labelledby={slide.kind === "image" ? undefined : titleId}
              aria-label={slide.kind === "image" ? slide.alt?.trim() || `Slide ${i + 1} of ${count}` : undefined}
              inert={!active}
              data-active={active}
              className={`hero-slide col-start-1 row-start-1 transition-opacity duration-700 ease-out motion-reduce:transition-none lg:h-full ${
                active ? "z-10 opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              {slide.kind === "showcase" ? (
                <HeroShowcase content={showcase} titleId={titleId} />
              ) : slide.kind === "image" ? (
                <HeroImageBanner slide={slide} label={`Slide ${i + 1} of ${count}`} />
              ) : (
                <HeroBanner slide={slide} titleId={titleId} />
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="relative z-20 mx-auto flex max-w-360 items-center gap-3 px-5 pb-8 lg:absolute lg:inset-x-0 lg:bottom-8 lg:justify-end lg:px-10 lg:pb-0">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play slides" : "Pause slides"}
            className={`${control} motion-reduce:hidden`}
          >
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
            </svg>
          </button>

          <ul className="flex items-center gap-2" aria-label="Choose a slide">
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Slide ${i + 1} of ${count}`}
                  aria-current={i === index ? "true" : undefined}
                  className="group grid h-11 place-items-center px-1 outline-none"
                >
                  <span
                    className={`relative block h-1.5 overflow-hidden rounded-full bg-white/30 transition-[width] duration-300 group-hover:bg-white/50 group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-cyan ${
                      i === index ? "w-12" : "w-6"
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

          <div className="ml-auto flex gap-2 lg:ml-2">
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className={control}>
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className={control}>
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
