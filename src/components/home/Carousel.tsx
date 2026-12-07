"use client";

import { useEffect, useRef, useState } from "react";
import type { CarouselProps } from "@/types/carousel";

export default function Carousel({
  labelledBy,
  itemsLabel,
  arrowTop = "clamp(6rem, 11vw, 9rem)",
  inset = true,
  children,
}: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      setAtStart(el.scrollLeft <= 4);
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  const arrow =
    "absolute z-10 -translate-y-1/2 hidden size-12 place-items-center rounded-full border border-line bg-white text-ink shadow-[0_8px_24px_-12px_rgba(17,17,17,0.35)] transition-colors hover:border-ink disabled:pointer-events-none disabled:opacity-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan md:grid";

  return (
    <div className={`relative ${inset ? "mx-5 lg:mx-10" : ""}`}>
      <ul
        ref={track}
        aria-labelledby={labelledBy}
        className="no-scrollbar relative flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2"
      >
        {children}
      </ul>
      <button
        type="button"
        aria-label={`Previous ${itemsLabel}`}
        onClick={() => step(-1)}
        disabled={atStart}
        style={{ top: arrowTop }}
        className={`${arrow} left-3`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={`Next ${itemsLabel}`}
        onClick={() => step(1)}
        disabled={atEnd}
        style={{ top: arrowTop }}
        className={`${arrow} right-3`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
    </div>
  );
} 
