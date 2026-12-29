"use client";

import { useId, useState } from "react";
import { MaterialSample, ShapeIcon } from "./StickerVisuals";
import type { OptionFieldProps } from "@/types/product";
import { formatCedi } from "@/utils/format";
import { choiceLabel, extraText } from "@/utils/pricing";

/* One option group on the product page: colour dots, boxes, sticker shapes and materials, or a dropdown */

export const focusWithin = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan";

/* a chosen option: light blue with a blue edge */
const picked = "has-checked:border-cyan-ink has-checked:bg-cyan/10 has-checked:shadow-[inset_0_0_0_1px_var(--color-cyan-ink)]";
const box = `relative cursor-pointer rounded-md border border-line bg-white transition-colors hover:border-ink/40 ${picked} ${focusWithin}`;

function RecommendedTag() {
  return (
    <span className="mt-1 inline-block rounded-full bg-cyan/15 px-2 py-0.5 text-[12px] font-semibold text-cyan-ink ring-1 ring-cyan-ink/30">
      Recommended
    </span>
  );
}

export default function OptionField({ group, value, onChange, selection, hideLabel }: OptionFieldProps) {
  const chosen = group.choices.find((c) => c.id === value);
  const name = `option-${group.id}`;
  const fieldId = useId();
  /* set when the shopper tries to buy without choosing */
  const [missing, setMissing] = useState(false);

  if (group.display === "select")
    return (
      <div>
        <label htmlFor={fieldId} className={hideLabel ? "sr-only" : "mb-3 block text-[16px] font-semibold"}>
          {group.label}
        </label>
        <div className="relative">
          <select
            id={fieldId}
            name={name}
            required={group.required}
            value={value}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? `${fieldId}-error` : undefined}
            onInvalid={() => setMissing(true)}
            onChange={(e) => {
              setMissing(false);
              onChange(e.target.value);
            }}
            className={`h-14 w-full cursor-pointer appearance-none rounded-md border bg-white pr-12 pl-4 text-[16px] outline-none transition-colors hover:border-ink/40 focus:border-cyan-ink focus:ring-2 focus:ring-cyan/30 ${missing ? "border-[#c8102e]" : "border-line"}`}
          >
            {group.required && (
              <option value="" disabled>
                Select…
              </option>
            )}
            {group.choices.map((c) => {
              const extra = extraText(c);
              return (
                <option key={c.id} value={c.id}>
                  {choiceLabel(c, selection)}
                  {c.recommended ? " (recommended)" : ""}
                  {extra ? `  ${extra}` : ""}
                </option>
              );
            })}
          </select>
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
        {chosen?.detail && <p className="mt-2 text-[14px] leading-relaxed text-graphite">{chosen.detail}</p>}
        {missing && (
          <p id={`${fieldId}-error`} className="mt-2 text-[14px] font-semibold text-[#c8102e]">
            Please choose a {group.label.toLowerCase()}.
          </p>
        )}
      </div>
    );

  /* cards with no descriptions are short centred boxes, like buttons */
  const plainCards = group.display === "card" && group.choices.every((c) => !c.detail);

  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "mb-3 text-[16px] font-semibold"}>
        {group.label}
        {group.display === "swatch" && chosen && <span className="ml-2 font-normal text-graphite">{chosen.label}</span>}
      </legend>

      {group.display === "swatch" && (
        <div className="flex flex-wrap gap-2.5">
          {group.choices.map((c) => (
            <label
              key={c.id}
              title={c.label}
              className={`grid size-10 cursor-pointer place-items-center rounded-full border-2 border-transparent transition-colors hover:border-line has-checked:border-ink ${focusWithin}`}
            >
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              <span className="sr-only">{c.label}</span>
              <span aria-hidden className="size-7 rounded-full ring-1 ring-black/15" style={{ background: c.hex }} />
            </label>
          ))}
        </div>
      )}

      {group.display === "pill" && (
        <div className="flex flex-wrap gap-3">
          {group.choices.map((c) => (
            <label key={c.id} className={`${box} flex min-h-16 min-w-30 flex-col justify-center px-4 py-2.5 text-[15px]`}>
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              {choiceLabel(c, selection)}
              {extraText(c) && <span className="text-[13px] text-graphite">{extraText(c)}</span>}
              {c.recommended && <RecommendedTag />}
            </label>
          ))}
        </div>
      )}

      {group.display === "shape" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {group.choices.map((c) => (
            <label key={c.id} className={`${box} flex items-center gap-4 p-2.5 pr-4`}>
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              <span className="grid size-16 shrink-0 place-items-center rounded-sm bg-paper p-3.5 text-ink/70">
                <ShapeIcon shape={c.id} />
              </span>
              <span className="flex flex-col text-[15px]">
                {c.label}
                {c.priceDelta ? <span className="text-[13px] text-graphite">+{formatCedi(c.priceDelta)} each</span> : null}
              </span>
            </label>
          ))}
        </div>
      )}

      {group.display === "material" && (
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
          {group.choices.map((c, i) => (
            <label key={c.id} className={`${box} flex flex-col p-2`}>
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              {i === 0 && (
                <span className="absolute -top-2.5 left-3 z-10 rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-cyan-ink ring-1 ring-cyan-ink/40">
                  Recommended
                </span>
              )}
              <span className="block aspect-[16/10] overflow-hidden rounded-sm">
                <MaterialSample material={c.id} />
              </span>
              <span className="px-1.5 pt-2.5 text-[15px] font-semibold leading-snug">{c.label}</span>
              {c.priceDelta ? <span className="px-1.5 text-[13px] text-graphite">+{formatCedi(c.priceDelta)} each</span> : null}
              {c.detail && <span className="px-1.5 pt-1 pb-1 text-[13px] leading-snug text-graphite">{c.detail}</span>}
            </label>
          ))}
        </div>
      )}

      {group.display === "card" && plainCards && (
        <div className="grid grid-cols-2 gap-3">
          {group.choices.map((c) => (
            <label key={c.id} className={`${box} flex min-h-16 flex-col items-center justify-center px-3 py-3 text-center`}>
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              <span className="text-[15px] font-semibold leading-snug">{c.label}</span>
              {extraText(c) && <span className="text-[13px] text-graphite">{extraText(c)}</span>}
              {c.recommended && <RecommendedTag />}
            </label>
          ))}
        </div>
      )}

      {group.display === "card" && !plainCards && (
        <div className="grid gap-3 sm:grid-cols-2">
          {group.choices.map((c) => (
            <label
              key={c.id}
              className={`${box} flex flex-col p-4`}
            >
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              <span className="flex items-baseline justify-between gap-3 text-[15px] font-semibold">
                {c.label}
                {extraText(c) && <span className="shrink-0 text-[13px] font-medium text-graphite">{extraText(c)}</span>}
              </span>
              {c.detail && <span className="mt-1.5 text-[14px] leading-relaxed text-graphite">{c.detail}</span>}
              {c.recommended && (
                <span>
                  <RecommendedTag />
                </span>
              )}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
