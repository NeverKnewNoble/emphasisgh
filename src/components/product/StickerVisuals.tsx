/* Sticker pictures for the product page: shape outlines for the shape choices, material samples
   for the material choices, and the large preview that follows the shopper's shape, size and material. */

import { useId } from "react";
import type { MaterialSampleProps, ShapeIconProps, StickerPreviewProps } from "@/types/product";

const LOGO = "/brand/emfarsis-wordmark.svg";

/* evenly spaced points round a centre, alternating between two radii (equal radii give a polygon) */
function polygon(points: number, outer: number, inner: number, cx = 50, cy = 50, turn = -90) {
  const step = 360 / (points * (outer === inner ? 1 : 2));
  const count = outer === inner ? points : points * 2;
  const pts = Array.from({ length: count }, (_, i) => {
    const r = i % 2 && outer !== inner ? inner : outer;
    const a = ((turn + i * step) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join("L")}Z`;
}

/* Every shape is drawn in a 100 × 100 box; `box` is the part of it the shape fills,
   used to place the size lines */
export const SHAPES: Record<string, { d: string; box: [number, number, number, number] }> = {
  circle: { d: "M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92Z", box: [4, 4, 96, 96] },
  square: { d: "M12 4h76a8 8 0 0 1 8 8v76a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8Z", box: [4, 4, 96, 96] },
  rectangle: { d: "M11 21h78a7 7 0 0 1 7 7v44a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7V28a7 7 0 0 1 7-7Z", box: [4, 21, 96, 79] },
  oval: { d: "M4 50a46 30 0 1 0 92 0a46 30 0 1 0-92 0Z", box: [4, 20, 96, 80] },
  heart: {
    d: "M50 92C21 71 4 54 4 32 4 17 15 7 28.5 7 38 7 45.5 12.5 50 20.5 54.5 12.5 62 7 71.5 7 85 7 96 17 96 32 96 54 79 71 50 92Z",
    box: [4, 7, 96, 92],
  },
  star: { d: polygon(5, 48, 20, 50, 53), box: [4.35, 5, 95.65, 91.8] },
  hexagon: { d: polygon(6, 46, 46, 50, 50, 0), box: [4, 10.16, 96, 89.84] },
  bubble: { d: "M14 8h72a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H42L24 90V72H14A10 10 0 0 1 4 62V18A10 10 0 0 1 14 8Z", box: [4, 8, 96, 90] },
  arch: { d: "M22 96V40a28 28 0 0 1 56 0v56Z", box: [22, 12, 78, 96] },
  jar: {
    d: "M36 6h28a4 4 0 0 1 4 4v8a4 4 0 0 1-2 3.5c8 4 12 10 12 18V88a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V39.5c0-8 4-14 12-18A4 4 0 0 1 32 18v-8a4 4 0 0 1 4-4Z",
    box: [22, 6, 78, 96],
  },
  starburst: { d: polygon(20, 46, 40), box: [4, 4, 96, 96] },
  "die-cut": {
    d: "M27 14c9-9 26-10 36-2 11-6 27 0 30 14 3 9-2 15 1 24 5 13-4 28-19 31-9 9-27 11-38 3-14 3-28-6-29-20-6-10-3-23 7-29-2-11 2-17 12-21Z",
    box: [4, 6, 96, 92],
  },
};

/* the size lines read the width from the chosen size, e.g. "7.5cm" */
const sizeOf = (label: string) => Number.parseFloat(label) || 0;
const fmt = (n: number) => `${Math.round(n * 10) / 10}cm`;

/* Material looks: surface fill, edge and how strongly the sheen shows */
type Look = { fill: string; stroke: string; dash?: string; sheen: number };
function looksFor(uid: string): Record<string, Look> {
  return {
    "white-vinyl": { fill: "#ffffff", stroke: "#d9dde2", sheen: 0.55 },
    vinyl: { fill: "#ffffff", stroke: "#d9dde2", sheen: 0.55 },
    paper: { fill: `url(#${uid}-paper)`, stroke: "#ddd6c8", sheen: 0 },
    clear: { fill: "rgba(255,255,255,0.35)", stroke: "#9aa3ad", dash: "3 2.5", sheen: 0.5 },
    gold: { fill: `url(#${uid}-gold)`, stroke: "#a87d1c", sheen: 0.45 },
    silver: { fill: `url(#${uid}-silver)`, stroke: "#8a9098", sheen: 0.5 },
    holographic: { fill: `url(#${uid}-holo)`, stroke: "#a8a6d8", sheen: 0.5 },
  };
}

const pickLook = (uid: string, material: string) => looksFor(uid)[material] ?? looksFor(uid)["white-vinyl"];

function Gradients({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fbf8f1" />
        <stop offset="1" stopColor="#efe9dc" />
      </linearGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f7e08a" />
        <stop offset="0.45" stopColor="#d4a52c" />
        <stop offset="0.7" stopColor="#f3d774" />
        <stop offset="1" stopColor="#b5861d" />
      </linearGradient>
      <linearGradient id={`${uid}-silver`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f4f5f7" />
        <stop offset="0.45" stopColor="#b9bfc6" />
        <stop offset="0.7" stopColor="#eceef1" />
        <stop offset="1" stopColor="#9097a0" />
      </linearGradient>
      <linearGradient id={`${uid}-holo`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6c6f0" />
        <stop offset="0.3" stopColor="#c3d9fb" />
        <stop offset="0.55" stopColor="#c9f5e4" />
        <stop offset="0.8" stopColor="#fbf1c2" />
        <stop offset="1" stopColor="#e2c4fa" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0.52" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.6" stopColor="#fff" stopOpacity="1" />
        <stop offset="0.72" stopColor="#fff" stopOpacity="1" />
        <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <pattern id={`${uid}-check`} width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="#eef0f3" />
        <rect width="4" height="4" fill="#e1e4e8" />
        <rect x="4" y="4" width="4" height="4" fill="#e1e4e8" />
      </pattern>
    </defs>
  );
}

/* Small outline of a shape, for the shape choices */
export function ShapeIcon({ shape }: ShapeIconProps) {
  const s = SHAPES[shape] ?? SHAPES.square;
  return (
    <svg viewBox="-4 -4 108 108" className="h-full w-full" aria-hidden>
      <path
        d={s.d}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeDasharray={shape === "die-cut" ? "7 5" : undefined}
      />
    </svg>
  );
}

/* A corner of a sticker in the chosen material, peeling back, for the material choices */
export function MaterialSample({ material }: MaterialSampleProps) {
  const uid = useId().replace(/:/g, "");
  const look = pickLook(uid, material);
  return (
    <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden>
      <Gradients uid={uid} />
      <rect width="160" height="100" fill={material === "clear" ? `url(#${uid}-check)` : "#e9ecef"} />
      <path d="M-4 -4H164V60L118 104H-4Z" fill={look.fill} stroke={look.stroke} strokeDasharray={look.dash} />
      {look.sheen > 0 && <path d="M-4 -4H164V60L118 104H-4Z" fill={`url(#${uid}-sheen)`} opacity={look.sheen * 0.6} />}
      <image href={LOGO} x="18" y="26" width="104" height="30" />
      {/* the peeled-back corner shows the white backing */}
      <path d="M164 60 118 104 128 58Z" fill="#ffffff" stroke="#cfd4da" />
      <path d="M164 60 118 104 128 58Z" fill="#000" opacity="0.05" />
    </svg>
  );
}

/* The large product picture: the sticker in the chosen shape and material, with its width and height marked */
export function StickerPreview({ shape, size, material }: StickerPreviewProps) {
  const uid = useId().replace(/:/g, "");
  const s = SHAPES[shape] ?? SHAPES.square;
  const look = pickLook(uid, material);

  const [x0, y0, x1, y1] = s.box;
  /* the chosen size is the longest side, so every shape fits the size the shopper picked */
  const longest = Math.max(x1 - x0, y1 - y0);
  const width = (sizeOf(size) * (x1 - x0)) / longest;
  const height = (sizeOf(size) * (y1 - y0)) / longest;

  /* the shape fills a 116-unit box in the 200 × 200 picture, centred a little low and left
     to leave room for the size lines */
  const scale = 1.16;
  const ox = 92 - 50 * scale;
  const oy = 108 - 50 * scale;
  const L = ox + x0 * scale;
  const R = ox + x1 * scale;
  const T = oy + y0 * scale;
  const B = oy + y1 * scale;

  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label={`${shape} sticker, ${fmt(width)} by ${fmt(height)}`}>
      <Gradients uid={uid} />
      <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="3" floodColor="#111" floodOpacity="0.18" />
      </filter>
      <clipPath id={`${uid}-clip`}>
        <path d={s.d} transform={`translate(${ox} ${oy}) scale(${scale})`} />
      </clipPath>

      {/* width line above, height line to the right */}
      <g stroke="#9aa1ab" strokeWidth="0.8" fill="none">
        <path d={`M${L} ${T - 12}H${R}M${L} ${T - 15}v6M${R} ${T - 15}v6`} />
        <path d={`M${R + 12} ${T}V${B}M${R + 9} ${T}h6M${R + 9} ${B}h6`} />
      </g>
      <g fill="#5a6070" fontSize="8.5" fontWeight="600" fontFamily="var(--font-sharp-sans), system-ui, sans-serif">
        <text x={(L + R) / 2} y={T - 17} textAnchor="middle">
          {fmt(width)}
        </text>
        <text x={R + 17} y={(T + B) / 2 + 3}>{fmt(height)}</text>
      </g>

      <g filter={`url(#${uid}-shadow)`}>
        {material === "clear" && <rect x={L} y={T} width={R - L} height={B - T} fill={`url(#${uid}-check)`} clipPath={`url(#${uid}-clip)`} />}
        <path
          d={s.d}
          transform={`translate(${ox} ${oy}) scale(${scale})`}
          fill={look.fill}
          stroke={look.stroke}
          strokeWidth={0.8 / scale}
          strokeDasharray={look.dash}
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <g clipPath={`url(#${uid}-clip)`}>
        {/* the logo keeps to the shape's width (the wordmark is 3.4 times as wide as it is tall) */}
        {(() => {
          const w = Math.min(68, (R - L) * 0.8);
          return <image href={LOGO} x={(L + R) / 2 - w / 2} y={(T + B) / 2 - w / 6.8} width={w} height={w / 3.4} />;
        })()}
        {look.sheen > 0 && <rect x={L} y={T} width={R - L} height={B - T} fill={`url(#${uid}-sheen)`} opacity={look.sheen * 0.45} />}
      </g>
      {shape === "die-cut" && (
        <path
          d={s.d}
          transform={`translate(${ox} ${oy}) scale(${scale * 1.04}) translate(-2 -2)`}
          fill="none"
          stroke="#07aaf7"
          strokeWidth="0.9"
          strokeDasharray="3 2.5"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
