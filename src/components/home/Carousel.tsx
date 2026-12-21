"use client";

import { Children, Fragment, cloneElement, isValidElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CarouselProps } from "@/types/carousel";

/* Copies of the items placed before and after the real ones, so the row never runs out.
   They are hidden from screen readers and skipped by the Tab key: the real items are the only ones announced. */
function copies(children: CarouselProps["children"]) {
  return Children.map(children, (child) =>
    isValidElement<{ "aria-hidden"?: boolean; "data-copy"?: boolean }>(child)
      ? cloneElement(child, { "aria-hidden": true, "data-copy": true })
      : child,
  );
}

/* A sideways-scrolling row with arrow buttons. When the items do not all fit, the row loops:
   scrolling past the last item carries on into the first, so it looks endless. */
export default function Carousel({
  labelledBy,
  itemsLabel,
  arrowTop = "clamp(6rem, 11vw, 9rem)",
  inset = true,
  children,
}: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [overflows, setOverflows] = useState(false);
  const count = Children.count(children);

  /* width of one full set of items, gap included: the distance between an item and its copy */
  const setWidth = useCallback(() => {
    const el = track.current;
    if (!el || el.children.length < count * 3) return 0;
    const first = el.children[0] as HTMLElement;
    const twin = el.children[count] as HTMLElement;
    return twin.offsetLeft - first.offsetLeft;
  }, [count]);

  /* keep the scroll position within the middle (real) set: jumping by exactly one set
     lands on an identical item, so the move cannot be seen */
  const recentre = useCallback(() => {
    const el = track.current;
    const w = setWidth();
    if (!el || !w) return;
    if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
    else if (el.scrollLeft >= w * 1.5) el.scrollLeft -= w;
  }, [setWidth]);

  /* loop only when the items are wider than the row */
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      if (!overflows) {
        setOverflows(el.scrollWidth > el.clientWidth + 4);
      } else {
        const w = setWidth();
        if (w && w <= el.clientWidth + 4) setOverflows(false);
        else recentre();
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [overflows, count, setWidth, recentre]);

  /* once the copies are in, start at the real first item */
  useLayoutEffect(() => {
    const el = track.current;
    if (!el || !overflows) return;
    el.scrollLeft = setWidth();
    el.querySelectorAll<HTMLElement>("[data-copy] a, [data-copy] button, [data-copy] input").forEach((n) => (n.tabIndex = -1));
  }, [overflows, count, setWidth]);

  useEffect(() => {
    const el = track.current;
    if (!el || !overflows) return;
    /* never jump under a finger that is still dragging the row */
    let touching = false;
    const later = () => {
      clearTimeout(settle.current);
      settle.current = setTimeout(() => !touching && recentre(), 140);
    };
    const down = () => (touching = true);
    const up = () => {
      touching = false;
      later();
    };
    el.addEventListener("scroll", later, { passive: true });
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    return () => {
      el.removeEventListener("scroll", later);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
      clearTimeout(settle.current);
    };
  }, [overflows, recentre]);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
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
        {overflows && <Fragment key="before">{copies(children)}</Fragment>}
        <Fragment key="items">{children}</Fragment>
        {overflows && <Fragment key="after">{copies(children)}</Fragment>}
      </ul>
      <button
        type="button"
        aria-label={`Previous ${itemsLabel}`}
        onClick={() => step(-1)}
        disabled={!overflows}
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
        disabled={!overflows}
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
