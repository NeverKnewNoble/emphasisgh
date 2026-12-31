"use client";

import type { SlideAlignFieldProps } from "@/types/admin";
import type { HeroSlideAlign } from "@/types/home";

/* each icon is four lines, drawn the way the words line up (like a design tool's menu) */
const OPTIONS: { value: HeroSlideAlign; label: string; lines: [number, number][] }[] = [
  { value: "left", label: "left", lines: [[4, 20], [4, 14], [4, 18], [4, 12]] },
  { value: "center", label: "center", lines: [[4, 20], [7, 17], [5, 19], [8, 16]] },
  { value: "right", label: "right", lines: [[4, 20], [10, 20], [6, 20], [12, 20]] },
  { value: "justify", label: "justified", lines: [[4, 20], [4, 20], [4, 20], [4, 14]] },
];

/* Small icon buttons that line up one part of the text card (small line, heading or text);
   they sit in the label row of that part's box */
export default function AlignField({ part, value, onChange }: SlideAlignFieldProps) {
  return (
    <div role="group" aria-label={`${part[0].toUpperCase()}${part.slice(1)} alignment`} className="inline-flex shrink-0 rounded-md bg-paper p-0.5 ring-1 ring-line">
      {OPTIONS.map((o) => {
        const on = value === o.value;
        const name = o.value === "justify" ? `Justify ${part}` : `Align ${part} ${o.label}`;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            aria-label={name}
            title={name}
            onClick={() => onChange(o.value)}
            className={`grid size-7 cursor-pointer place-items-center rounded outline-none transition-colors focus-visible:outline-2 focus-visible:outline-ink ${
              on ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-graphite hover:text-ink"
            }`}
          >
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              {o.lines.map(([x1, x2], i) => (
                <path key={i} d={`M${x1} ${6 + i * 4}H${x2}`} />
              ))}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
