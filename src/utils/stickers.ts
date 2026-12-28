import type { Look } from "@/types/product";

/* Drawing helpers for the sticker pictures on the product page */

/* evenly spaced points round a centre, alternating between two radii (equal radii give a polygon) */
export function polygon(points: number, outer: number, inner: number, cx = 50, cy = 50, turn = -90) {
  const step = 360 / (points * (outer === inner ? 1 : 2));
  const count = outer === inner ? points : points * 2;
  const pts = Array.from({ length: count }, (_, i) => {
    const r = i % 2 && outer !== inner ? inner : outer;
    const a = ((turn + i * step) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join("L")}Z`;
}

/* the size lines read the width from the chosen size, e.g. "7.5cm" */
export const sizeOf = (label: string) => Number.parseFloat(label) || 0;
export const fmt = (n: number) => `${Math.round(n * 10) / 10}cm`;

/* Material looks: surface fill, edge and how strongly the sheen shows */
export function looksFor(uid: string): Record<string, Look> {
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

export const pickLook = (uid: string, material: string) => looksFor(uid)[material] ?? looksFor(uid)["white-vinyl"];
