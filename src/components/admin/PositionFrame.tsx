"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { PositionFrameProps } from "@/types/admin";
import { loadPixels, pixelUnder, spareRoom } from "@/utils/pixel";
import { notify } from "@/utils/toast";

const clamp = (n: number) => Math.min(100, Math.max(0, n));
const parse = (position?: string) => {
  const [x, y] = (position ?? "50% 50%").split(" ").map(parseFloat);
  return { x, y };
};

/* the colour-picking cursor: an eyedropper pen whose tip (3, 29) is the pixel picked, with a white edge
   so it shows on any picture */
const PEN = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" stroke-linejoin="round"><path d="M3 29 5 22 17 10 22 15 10 27ZM15 8 18 5 20 7 23 4Q26 2 28 4T28 9L25 12 27 14 24 17Z" fill="#fff" stroke="#fff" stroke-width="4"/><path d="M3 29 5 22 17 10 22 15 10 27Z" fill="#fff" stroke="#111" stroke-width="1.6"/><path d="M15 8 18 5 20 7 23 4Q26 2 28 4T28 9L25 12 27 14 24 17Z" fill="#111"/></svg>`;
const PEN_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(PEN)}") 3 29, crosshair`;

/* A picture in the shape it has on the site, moved by dragging or with the arrow keys.
   It reports CSS object-position, which the page then uses for the same picture.
   While onPick is set it stays still instead, and a click reports the colour under the pen. */
export default function PositionFrame({ src, fit, position, fillColor, label, onChange, onPick, onPickCancel }: PositionFrameProps) {
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const at = parse(position);

  const behind = fillColor || "#ffffff";

  const room = () => {
    const el = img.current;
    if (!el || !el.naturalWidth) return { x: 0, y: 0 };
    return spareRoom({ width: el.clientWidth, height: el.clientHeight }, { width: el.naturalWidth, height: el.naturalHeight }, fit);
  };

  /* moves the picture dx, dy screen pixels from a starting position; a side with no room stays put */
  const move = (from: { x: number; y: number }, dx: number, dy: number) => {
    const r = room();
    const x = Math.abs(r.x) < 1 ? from.x : clamp(from.x + (dx / r.x) * 100);
    const y = Math.abs(r.y) < 1 ? from.y : clamp(from.y + (dy / r.y) * 100);
    const next = `${Math.round(x)}% ${Math.round(y)}%`;
    if (next !== (position ?? "50% 50%")) onChange(next);
  };

  /* ---------- picking a colour ---------- */

  const picking = !!onPick;
  // the picture's pixels, loaded once when picking starts
  const pixels = useRef<ReturnType<typeof loadPixels> | null>(null);
  const cancelPick = useEffectEvent(() => onPickCancel?.());

  useEffect(() => {
    if (!picking) return;
    frame.current?.focus({ preventScroll: true });
    frame.current?.scrollIntoView({ block: "center" });
    // caught before anything else on the page, wherever the focus is, so Escape only stops the picking
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      cancelPick();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [picking]);

  useEffect(() => {
    if (!picking) return;
    const stop = new AbortController();
    const loading = loadPixels(src, behind, stop.signal);
    pixels.current = loading;
    loading.catch((err) => {
      if (stop.signal.aborted) return;
      notify.error(err, { id: "pick-colour", title: "Couldn’t read the colours of this picture" });
      cancelPick();
    });
    return () => {
      stop.abort();
      pixels.current = null;
    };
  }, [picking, src, behind]);

  const pick = async (clientX: number, clientY: number) => {
    const loading = pixels.current;
    if (!loading || !img.current) return;
    const box = img.current.getBoundingClientRect();
    const loaded = await loading.catch(() => null); // the effect above reports why
    // picking may have ended, or the picture changed, while it loaded
    if (!loaded || pixels.current !== loading) return;
    const spot = pixelUnder({ x: clientX - box.left, y: clientY - box.top }, box, loaded.size, fit, at);
    if (spot) onPick?.(loaded.read(spot.x, spot.y));
  };

  const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  return (
    <div
      ref={frame}
      role="group"
      tabIndex={0}
      aria-label={picking ? `${label}: click a colour to pick it, or press Escape to stop.` : `${label}: part that shows. Use the arrow keys to move the picture.`}
      className={`absolute inset-0 outline-none select-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-cyan ${
        picking ? "" : "cursor-grab touch-none active:cursor-grabbing"
      }`}
      style={picking ? { cursor: PEN_CURSOR } : undefined}
      onClick={(e) => {
        if (picking) void pick(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (picking || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { px: e.clientX, py: e.clientY, ...at };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) move(d, e.clientX - d.px, e.clientY - d.py);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const k = KEYS[e.key];
        if (!k || picking) return;
        e.preventDefault();
        move(at, k[0] * 8, k[1] * 8);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- uploaded picture or local preview */}
      <img
        ref={img}
        src={src}
        alt=""
        draggable={false}
        className="h-full w-full"
        style={{ objectFit: fit, objectPosition: position ?? "50% 50%", backgroundColor: behind }}
      />
    </div>
  );
}
