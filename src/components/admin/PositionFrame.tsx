"use client";

import { useRef } from "react";
import type { PositionFrameProps } from "@/types/admin";

const clamp = (n: number) => Math.min(100, Math.max(0, n));
const parse = (position?: string) => {
  const [x, y] = (position ?? "50% 50%").split(" ").map(parseFloat);
  return { x, y };
};

/* A picture in the shape it has on the site, moved by dragging or with the arrow keys.
   It reports CSS object-position, which the page then uses for the same picture. */
export default function PositionFrame({ src, fit, position, fillColor, label, onChange }: PositionFrameProps) {
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const at = parse(position);

  /* the spare room on each side: negative when the picture is larger than the frame ("cover") */
  const room = () => {
    const el = img.current;
    if (!el || !el.naturalWidth) return { x: 0, y: 0 };
    const sx = el.clientWidth / el.naturalWidth;
    const sy = el.clientHeight / el.naturalHeight;
    const scale = fit === "cover" ? Math.max(sx, sy) : Math.min(sx, sy);
    return { x: el.clientWidth - el.naturalWidth * scale, y: el.clientHeight - el.naturalHeight * scale };
  };

  /* moves the picture dx, dy screen pixels from a starting position; a side with no room stays put */
  const move = (from: { x: number; y: number }, dx: number, dy: number) => {
    const r = room();
    const x = Math.abs(r.x) < 1 ? from.x : clamp(from.x + (dx / r.x) * 100);
    const y = Math.abs(r.y) < 1 ? from.y : clamp(from.y + (dy / r.y) * 100);
    const next = `${Math.round(x)}% ${Math.round(y)}%`;
    if (next !== (position ?? "50% 50%")) onChange(next);
  };

  const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={`${label}: part that shows. Use the arrow keys to move the picture.`}
      className="absolute inset-0 cursor-grab touch-none outline-none select-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-cyan active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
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
        if (!k) return;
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
        style={{ objectFit: fit, objectPosition: position ?? "50% 50%", backgroundColor: fillColor || "#ffffff" }}
      />
    </div>
  );
}
