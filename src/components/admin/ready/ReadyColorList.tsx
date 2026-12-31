"use client";

import { useId, useState } from "react";
import type { ReadyColorListProps, ReadyColorRowProps } from "@/types/admin";
import type { ReadyColor } from "@/types/site";
import { adminError, adminIconButton, adminInput, move } from "@/utils/adminUi";
import { fitImage, isPicture } from "@/utils/imageFit";
import { isPendingPicture } from "@/utils/pictures";
import { colorId } from "@/utils/readyItems";
import { focus } from "@/utils/ui";

/* colour photos are square like the product photos, so the main photo can be swapped for one */
const PHOTO = { width: 1000, height: 1000 };
const HEX = /^#[0-9a-f]{6}$/i;
const MAX_COLORS = 30;

/* "#abc" or "1d4ed8" as "#aabbcc" / "#1d4ed8"; null when it isn't a colour */
const toHex = (s: string) => {
  const m = s.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  return `#${(m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1]).toLowerCase()}`;
};

/* One colour row: swatch picker, hex code, name, optional photo, move and remove */
function ColorRow({ color, index, total, onChange, onMove, onRemove }: ReadyColorRowProps) {
  const id = useId();
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = color.name.trim() || `Colour ${index + 1}`;

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isPicture(file)) return setError("Choose a JPG, PNG or WebP picture.");
    setBusy(true);
    setError(null);
    try {
      /* only fitted here and kept in the page; the editor's Save uploads it */
      onChange({ image: await fitImage(file, { ...PHOTO, fit: "cover" }) });
    } catch {
      setError("That photo couldn't be used. Try another one.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-md bg-white p-3 ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-black/15 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cyan" style={{ backgroundColor: color.hex }}>
          <span className="sr-only">Pick the colour of {label}</span>
          <input
            type="color"
            value={HEX.test(color.hex) ? color.hex : "#000000"}
            onChange={(e) => {
              setHexDraft(null);
              onChange({ hex: e.target.value.toLowerCase() });
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <div className="w-28">
          <label htmlFor={`${id}-hex`} className="sr-only">
            Colour code of {label}
          </label>
          <input
            id={`${id}-hex`}
            value={hexDraft ?? color.hex}
            onChange={(e) => {
              setHexDraft(e.target.value);
              const hex = toHex(e.target.value);
              if (hex) onChange({ hex });
            }}
            onBlur={() => setHexDraft(null)}
            spellCheck={false}
            aria-invalid={(hexDraft !== null && !toHex(hexDraft)) || undefined}
            className={`${adminInput} font-mono text-[15px]`}
          />
        </div>
        <div className="min-w-40 flex-1">
          <label htmlFor={`${id}-name`} className="sr-only">
            Colour name
          </label>
          <input
            id={`${id}-name`}
            value={color.name}
            maxLength={40}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="Royal blue"
            aria-invalid={!color.name.trim() || undefined}
            className={adminInput}
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-md bg-paper ring-1 ring-line">
            {color.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploaded photo or local preview
              <img src={color.image} alt={`Photo of ${label}`} className="h-full w-full object-cover" />
            ) : (
              <span aria-hidden className="grid h-full place-items-center text-[11px] text-graphite">
                No photo
              </span>
            )}
            {busy && <span className="absolute inset-0 grid place-items-center bg-white/70 text-[11px] font-semibold">…</span>}
          </div>
          <label
            htmlFor={`${id}-file`}
            className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line bg-white px-3 text-[14px] font-semibold transition-colors hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-cyan"
          >
            {color.image ? "Change photo" : "Add photo"}
            <span className="sr-only"> for {label}</span>
            <input id={`${id}-file`} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="sr-only" />
          </label>
          {color.image && (
            <button type="button" onClick={() => onChange({ image: undefined })} className={`rounded-sm text-[14px] font-semibold text-graphite underline underline-offset-4 hover:text-[#c8102e] ${focus}`}>
              Remove photo<span className="sr-only"> of {label}</span>
            </button>
          )}
        </div>
        <div className="ml-auto flex items-center">
          <button type="button" className={adminIconButton} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${label} up`}>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>
          <button type="button" className={adminIconButton} disabled={index === total - 1} onClick={() => onMove(index + 1)} aria-label={`Move ${label} down`}>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <button type="button" className={adminIconButton} onClick={onRemove} aria-label={`Remove ${label}`}>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
            </svg>
          </button>
        </div>
      </div>
      {isPendingPicture(color.image) && <p className="mt-2 text-[14px] text-graphite">The photo is uploaded when you save.</p>}
      {error && <p className={adminError}>{error}</p>}
    </li>
  );
}

/* The colours a product comes in. Shoppers pick one; a colour with a photo shows that photo. */
export default function ReadyColorList({ colors, onChange, error }: ReadyColorListProps) {
  const update = (i: number, patch: Partial<ReadyColor>) => onChange(colors.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const add = () => onChange([...colors, { id: colorId(`colour-${colors.length + 1}`, colors), name: "", hex: "#111111" }]);

  return (
    <div>
      <h2 className="text-[17px] font-bold">Colours</h2>
      <p className="mt-1 text-[15px] text-graphite">
        {colors.length
          ? `Customers choose one of these ${colors.length} colours. Add a photo to show the product in that colour.`
          : "No colours yet, so it is sold in one colour. Add colours if customers can choose, such as Black, White and Royal blue."}
      </p>
      {colors.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {colors.map((c, i) => (
            <ColorRow
              key={c.id}
              color={c}
              index={i}
              total={colors.length}
              onChange={(patch) => update(i, patch)}
              onMove={(to) => onChange(move(colors, i, to))}
              onRemove={() => onChange(colors.filter((_, j) => j !== i))}
            />
          ))}
        </ul>
      )}
      {error && <p className={adminError}>{error}</p>}
      <button
        type="button"
        onClick={add}
        disabled={colors.length >= MAX_COLORS}
        className={`mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-dashed border-line px-4 text-[15px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink disabled:opacity-40 ${focus}`}
      >
        <span aria-hidden className="text-[20px] leading-none">
          +
        </span>
        Add colour
      </button>
    </div>
  );
}
