"use client";

import { useId } from "react";
import type { SizeMixFieldProps } from "@/types/product";
import { extraText } from "@/utils/pricing";

/* "Order several sizes": one number box per size, e.g. S 2, M 20, L 5 */

const MAX = 100_000;

export default function SizeMixField({ group, counts, onChange }: SizeMixFieldProps) {
  const id = useId();
  return (
    <fieldset>
      <legend className="mb-3 text-[16px] font-semibold">How many of each {group.label.toLowerCase()}?</legend>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {group.choices.map((c, i) => {
          const extra = extraText(c);
          return (
            <div key={c.id} className="flex flex-col">
              <label htmlFor={`${id}-${c.id}`} className="text-[14px] font-semibold">
                {c.label}
                {extra && <span className="ml-1 text-[12px] font-normal text-graphite">{extra}</span>}
              </label>
              <input
                id={`${id}-${c.id}`}
                name={i === 0 ? "size-mix-first" : undefined}
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX}
                step={1}
                placeholder="0"
                value={counts[c.id] ? counts[c.id] : ""}
                onChange={(e) => {
                  const n = e.target.valueAsNumber;
                  onChange({ ...counts, [c.id]: Number.isFinite(n) && n > 0 ? Math.min(MAX, Math.floor(n)) : 0 });
                }}
                className="mt-1.5 h-12 w-full rounded-md border border-line bg-white px-3 text-[15px] outline-none transition-colors hover:border-ink/40 focus:border-cyan-ink focus:ring-2 focus:ring-cyan/30"
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
