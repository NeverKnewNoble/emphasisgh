"use client";

import type { SlideAlignFieldProps } from "@/types/admin";
import type { HeroSlideAlign } from "@/types/home";

/* each icon is four lines, drawn the way the words line up (like a design tool's menu) */
const OPTIONS: { value: HeroSlideAlign; label: string; lines: [number, number][] }[] = [
  { value: "left", label: "Left", lines: [[4, 20], [4, 14], [4, 18], [4, 12]] },
  { value: "center", label: "Center", lines: [[4, 20], [7, 17], [5, 19], [8, 16]] },
  { value: "right", label: "Right", lines: [[4, 20], [10, 20], [6, 20], [12, 20]] },
  { value: "justify", label: "Justify", lines: [[4, 20], [4, 20], [4, 20], [4, 14]] },
];

/* Text alignment for the whole text card: small line, heading, text and where the button sits */
export default function AlignField({ id, value, onChange }: SlideAlignFieldProps) {
  const current = value ?? "left";
  return (
    <div>
      <p id={`${id}-label`} className="mb-1.5 text-[15px] font-semibold">
        Text alignment
      </p>
      <div role="group" aria-labelledby={`${id}-label`} className="inline-flex rounded-md bg-paper p-1 ring-1 ring-line">
        {OPTIONS.map((o) => {
          const on = current === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              title={`Align ${o.label.toLowerCase()}`}
              onClick={() => onChange(o.value)}
              className={`flex cursor-pointer flex-col items-center gap-0.5 rounded px-3 py-1.5 text-[12px] font-semibold outline-none transition-colors focus-visible:outline-2 focus-visible:outline-ink ${
                on ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-graphite hover:text-ink"
              }`}
            >
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {o.lines.map(([x1, x2], i) => (
                  <path key={i} d={`M${x1} ${6 + i * 4}H${x2}`} />
                ))}
              </svg>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
