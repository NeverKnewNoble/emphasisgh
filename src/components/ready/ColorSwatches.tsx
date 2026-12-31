"use client";

import type { ColorSwatchesProps } from "@/types/site";

/* "Colour: Royal blue": one round swatch per colour, as a radio group. The first swatch is
   `${id}-first` so a "Choose a colour" error can focus it. */
export default function ColorSwatches({ id, colors, value, onChange, error }: ColorSwatchesProps) {
  const chosen = colors.find((c) => c.id === value);
  const errorId = `${id}-error`;
  return (
    <fieldset id={id} aria-describedby={error ? errorId : undefined}>
      <legend className="mb-3 text-[16px] font-semibold">
        Colour:{" "}
        {chosen ? <span className="font-normal">{chosen.name}</span> : <span className="font-normal text-graphite">please choose one</span>}
      </legend>
      <div className="flex flex-wrap gap-2.5">
        {colors.map((c, i) => (
          <label
            key={c.id}
            title={c.name}
            className={`relative grid size-11 cursor-pointer place-items-center rounded-full ring-2 ring-offset-2 transition-shadow has-checked:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-cyan ${
              error ? "ring-[#c8102e]/50" : "ring-transparent hover:ring-line"
            }`}
          >
            <input
              id={i === 0 ? `${id}-first` : undefined}
              type="radio"
              name={id}
              value={c.id}
              checked={value === c.id}
              onChange={() => onChange(c.id)}
              aria-invalid={error ? true : undefined}
              className="sr-only"
            />
            <span aria-hidden className="size-9 rounded-full ring-1 ring-ink/20 ring-inset" style={{ backgroundColor: c.hex }} />
            <span className="sr-only">{c.name}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-[14px] font-semibold text-[#c8102e]">
          {error}
        </p>
      )}
    </fieldset>
  );
}
