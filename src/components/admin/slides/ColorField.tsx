"use client";

import { useState } from "react";
import type { SlideColorFieldProps } from "@/types/admin";
import { adminError } from "@/utils/adminUi";

/* brand colours first, then a few neutrals */
const PRESETS = [
  { name: "Navy", hex: "#0b1f3a" },
  { name: "Ink black", hex: "#111111" },
  { name: "White", hex: "#ffffff" },
  { name: "Cyan", hex: "#07aaf7" },
  { name: "Deep cyan", hex: "#04699a" },
  { name: "Orange", hex: "#ff6600" },
  { name: "Red", hex: "#e30613" },
  { name: "Yellow", hex: "#ffcc00" },
  { name: "Green", hex: "#00a651" },
  { name: "Charcoal", hex: "#1c1e22" },
  { name: "Grey", hex: "#5a6070" },
  { name: "Light grey", hex: "#f2f4f6" },
];

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/* "#abc" or "abc123" as "#aabbcc" / "#abc123"; null when it isn't a colour */
const toHex = (s: string) => {
  const m = s.trim().match(HEX);
  if (!m) return null;
  const digits = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${digits.toLowerCase()}`;
};

const swatch = "size-7 shrink-0 cursor-pointer rounded-full ring-1 ring-black/15 ring-inset outline-none transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const picked = "outline-2 outline-offset-2 outline-ink";

/* One colour of the banner: a preset swatch, any colour from the picker, a typed hex code, or a pixel of the picture.
   "Default" clears it, so the banner uses its usual colour. */
export default function ColorField({ id, label, value, defaultColor, error, onChange, onPickFromPicture }: SlideColorFieldProps) {
  // the hex box keeps what's typed until it is a colour; it shows the saved colour again on blur
  const [draft, setDraft] = useState<string | null>(null);
  const current = value?.toLowerCase();

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[15px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.hex}
            type="button"
            aria-label={p.name}
            aria-pressed={current === p.hex}
            title={`${p.name} ${p.hex}`}
            onClick={() => onChange(p.hex)}
            style={{ backgroundColor: p.hex }}
            className={`${swatch} ${current === p.hex ? picked : ""}`}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <label className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-line focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
          <span className="sr-only">Any colour for {label.toLowerCase()}</span>
          <input
            type="color"
            value={current ?? (toHex(defaultColor) || "#ffffff")}
            onChange={(e) => onChange(e.target.value)}
            className="absolute -inset-2 size-[calc(100%+1rem)] cursor-pointer border-0 p-0 outline-none"
          />
        </label>
        <input
          id={id}
          value={draft ?? current ?? ""}
          onChange={(e) => {
            setDraft(e.target.value);
            const hex = toHex(e.target.value);
            if (hex) onChange(hex);
            else if (!e.target.value.trim()) onChange(undefined);
          }}
          onBlur={() => setDraft(null)}
          placeholder="Default"
          aria-label={`${label}, hex code`}
          aria-invalid={!!error || (draft !== null && !!draft.trim() && !toHex(draft)) || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          spellCheck={false}
          maxLength={7}
          className="h-9 w-28 rounded-md border border-line bg-white px-2.5 font-mono text-[14px] uppercase outline-none transition-colors placeholder:normal-case placeholder:font-sans hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]"
        />
        <button
          type="button"
          onClick={() => {
            setDraft(null);
            onChange(undefined);
          }}
          disabled={!current}
          title={current ? "Go back to the usual colour" : "Using the usual colour"}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-[14px] font-semibold text-cyan-ink outline-none hover:underline focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default disabled:text-graphite disabled:no-underline"
        >
          <span aria-hidden style={{ backgroundColor: defaultColor }} className="size-4 rounded-full ring-1 ring-black/20 ring-inset" />
          {current ? "Default" : "Default (in use)"}
        </button>
      </div>
      {onPickFromPicture && (
        <button
          type="button"
          onClick={onPickFromPicture}
          className="mt-3 h-9 w-full cursor-pointer rounded-md border border-line bg-white px-3 text-[14px] font-semibold outline-none transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Pick from picture
        </button>
      )}
      {error && (
        <p id={`${id}-error`} className={adminError}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
