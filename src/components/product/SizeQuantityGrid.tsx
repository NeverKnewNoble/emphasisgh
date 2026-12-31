"use client";

import type { SizeQuantityGridProps } from "@/types/product";

/* "Size and quantity" (Vistaprint style): one number box per size with the size written inside it,
   e.g. S 3, M 56, L 4. The total under the boxes is the order quantity. Purely presentational:
   the caller keeps the counts and decides what they mean (one size or a mix). */

const MAX = 100_000;

export const sizeQuantityTotal = (values: Record<string, number>) => Object.values(values).reduce((n, v) => n + (v > 0 ? v : 0), 0);

export default function SizeQuantityGrid({ id, sizes, values, onChange, unit = "items", label = "Size and quantity", error }: SizeQuantityGridProps) {
  const total = sizeQuantityTotal(values);
  const errorId = `${id}-error`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="mb-3 text-[15px] font-semibold">{label}</legend>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
        {sizes.map((s, i) => (
          <div key={s.id} className="flex flex-col">
            <label
              className={`relative block rounded-md border bg-white transition-colors focus-within:border-cyan-ink focus-within:ring-2 focus-within:ring-cyan/30 ${
                s.disabled ? "border-line/60 bg-paper opacity-60" : error ? "border-[#c8102e]" : "border-line hover:border-ink/40"
              }`}
            >
              <span className="pointer-events-none absolute top-1.5 left-3 text-[11px] font-semibold text-graphite">{s.label}</span>
              <input
                id={i === 0 ? `${id}-first` : `${id}-${s.id}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX}
                step={1}
                placeholder="0"
                disabled={s.disabled}
                aria-label={`${s.label}${s.disabled ? " (sold out)" : ""}, how many`}
                aria-invalid={error ? true : undefined}
                value={values[s.id] ? values[s.id] : ""}
                onChange={(e) => {
                  const n = e.target.valueAsNumber;
                  onChange({ ...values, [s.id]: Number.isFinite(n) && n > 0 ? Math.min(MAX, Math.floor(n)) : 0 });
                }}
                className="h-13 w-full rounded-md bg-transparent px-3 pt-5 pb-1.5 text-[15px] outline-none disabled:cursor-not-allowed"
              />
            </label>
            {(s.note || s.disabled) && <span className="mt-1 text-[12px] text-graphite">{s.disabled ? "Sold out" : s.note}</span>}
          </div>
        ))}
      </div>
      <p className="mt-3 text-[14px] text-graphite" aria-live="polite">
        Total: <span className="font-semibold text-ink">{total}</span> {unit}
      </p>
      {error && (
        <p id={errorId} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
          {error}
        </p>
      )}
    </fieldset>
  );
}
