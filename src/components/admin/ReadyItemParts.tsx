"use client";

import { useId, useState } from "react";
import type { PhotoStripProps, SizeListProps } from "@/types/admin";
import type { ReadySize } from "@/types/site";
import { adminError, adminInput, adminLabel, move } from "@/utils/adminUi";
import { fitImage, isPicture } from "@/utils/imageFit";
import { sizeLabel } from "@/utils/pricing";
import { isPendingPicture } from "@/utils/pictures";
import { sizeId, toInches } from "@/utils/readyItems";
import { focus } from "@/utils/ui";

/* Pieces of the "Products for sale" item editor: its photos and its sizes */

/* photos are fitted to a square so every tile on /ready-made lines up */
const PHOTO = { width: 1000, height: 1000 };
const MAX_PHOTOS = 6;
const CLOTHING_SIZES = ["S", "M", "L", "XL", "XXL"];

/* Photos of one item: the first is the main photo on the site */
export function PhotoStrip({ item, onChange }: PhotoStripProps) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_PHOTOS - item.images.length;
  const pending = item.images.some(isPendingPicture);

  const add = async (files: File[]) => {
    const pictures = files.filter(isPicture).slice(0, room);
    setError(
      pictures.length < files.length
        ? files.length > room
          ? `Up to ${MAX_PHOTOS} photos per product: the rest were skipped.`
          : "Some files were skipped: choose JPG, PNG or WebP pictures."
        : null,
    );
    if (!pictures.length) return;
    setBusy(true);
    /* each photo is only fitted here and kept in the page; the editor's Save uploads it */
    const fitted: string[] = [];
    try {
      for (const f of pictures) fitted.push(await fitImage(f, { ...PHOTO, fit: "cover" }));
    } catch {
      setError("A photo couldn't be used. Try another one.");
    } finally {
      /* the photos fitted before a failure are kept */
      if (fitted.length) onChange([...item.images, ...fitted]);
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-[15px] font-semibold">Photos</p>
      <ul className="flex flex-wrap gap-3">
        {item.images.map((src, i) => (
          <li key={i} className="w-28">
            <div className="relative aspect-square overflow-hidden rounded-md bg-paper ring-1 ring-line">
              {/* eslint-disable-next-line @next/next/no-img-element -- local photo, not uploaded yet */}
              <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute top-1.5 left-1.5 rounded-full bg-ink px-2 py-0.5 text-[12px] font-semibold text-white">Main</span>}
            </div>
            <div className="mt-1 flex justify-between text-[13px] font-semibold">
              {i > 0 ? (
                <button type="button" onClick={() => onChange(move(item.images, i, 0))} className={`rounded-sm text-cyan-ink hover:underline ${focus}`}>
                  Make main
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => onChange(item.images.filter((_, j) => j !== i))}
                className={`rounded-sm text-graphite hover:text-[#c8102e] ${focus}`}
              >
                Remove<span className="sr-only"> photo {i + 1}</span>
              </button>
            </div>
          </li>
        ))}
        {room > 0 && (
          <li className="w-28">
            <label
              htmlFor={`${id}-file`}
              className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-line text-center text-[14px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink has-focus-visible:outline-2 has-focus-visible:outline-cyan"
            >
              {busy ? (
                "Fitting…"
              ) : (
                <>
                  <span aria-hidden className="text-[24px] leading-none">
                    +
                  </span>
                  Add photos
                </>
              )}
              <input
                id={`${id}-file`}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = "";
                  add(files);
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p className="mt-2 text-[14px] text-graphite">Up to {MAX_PHOTOS} photos, cropped to a square. The first is the main photo.</p>
      {pending && !busy && (
        <p role="status" className="mt-2 rounded-md border border-orange/40 bg-orange/10 px-3 py-2 text-[14px] font-semibold text-[#b34700]">
          Save changes to apply the new photos.
        </p>
      )}
      {error && (
        <p role="alert" className={adminError}>
          {error}
        </p>
      )}
    </div>
  );
}

/* The sizes an item comes in. Sizes are either a name (S, XL, 11oz) or a measured
   width × height, shown in cm and inches like the banner sizes. Each can cost extra and
   can be marked sold out. */
export function SizeList({ item, onChange }: SizeListProps) {
  const id = useId();
  const [kind, setKind] = useState<"name" | "measured">("name");
  const [label, setLabel] = useState("");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [error, setError] = useState<string | null>(null);

  const update = (i: number, patch: Partial<ReadySize>) => onChange(item.sizes.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const addSize = () => {
    let next: ReadySize;
    if (kind === "name") {
      const text = label.trim();
      if (!text) return setError("Type the size first, for example M or 11oz.");
      next = { id: sizeId(text, item.sizes), label: text };
    } else {
      const [a, b] = [Number(w), Number(h)];
      if (!(a > 0) || !(b > 0)) return setError("Type both the width and the height.");
      const size = { w: toInches(a, unit), h: toInches(b, unit) };
      const text = sizeLabel(size);
      next = { id: sizeId(text, item.sizes), label: text, size };
    }
    if (item.sizes.some((s) => s.label.toLowerCase() === next.label.toLowerCase())) return setError(`${next.label} is already in the list.`);
    onChange([...item.sizes, next]);
    setLabel("");
    setW("");
    setH("");
    setError(null);
  };

  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSize();
    }
  };

  const out = item.sizes.filter((s) => s.soldOut).length;

  return (
    <div>
      <h2 className="text-[17px] font-bold">Sizes</h2>
      <p className="mt-1 text-[15px] text-graphite">
        {item.sizes.length
          ? `Customers must choose one of these ${item.sizes.length} sizes.${out ? ` ${out} ${out === 1 ? "is" : "are"} sold out.` : ""}`
          : "No sizes yet, so it is sold as one size. Add sizes below if it comes in more than one."}
      </p>

      {item.sizes.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3">
          {item.sizes.map((s, i) => (
            <li key={s.id} className={`rounded-md p-4 ring-1 ${s.soldOut ? "bg-[#c8102e]/4 ring-[#c8102e]/30" : "bg-white ring-line"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[17px] font-bold">{s.label}</p>
                  <p className={`mt-1 inline-flex items-center gap-1.5 text-[15px] font-semibold ${s.soldOut ? "text-[#c8102e]" : "text-[#1a7f37]"}`}>
                    <span aria-hidden>{s.soldOut ? "✕" : "✓"}</span>
                    {s.soldOut ? "Sold out: customers can't choose this size" : "In stock: customers can buy this size"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => update(i, { soldOut: !s.soldOut || undefined })}
                    className={`min-h-11 rounded-md px-4 text-[15px] font-semibold transition-colors ${
                      s.soldOut ? "bg-[#1a7f37] text-white hover:bg-[#156b2e]" : "border-2 border-[#c8102e] bg-white text-[#c8102e] hover:bg-[#c8102e]/5"
                    } ${focus}`}
                  >
                    {s.soldOut ? `Mark ${s.label} as back in stock` : `Mark ${s.label} as sold out`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(item.sizes.filter((_, j) => j !== i))}
                    className={`min-h-11 rounded-md px-3 text-[15px] font-semibold text-graphite underline underline-offset-4 hover:text-[#c8102e] ${focus}`}
                  >
                    Remove size<span className="sr-only"> {s.label}</span>
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label htmlFor={`${id}-extra-${s.id}`} className="text-[15px] font-semibold">
                  Extra cost for this size (GH₵)
                </label>
                <input
                  id={`${id}-extra-${s.id}`}
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={s.priceDelta ?? ""}
                  placeholder="0"
                  onChange={(e) => update(i, { priceDelta: Number(e.target.value) > 0 ? Number(e.target.value) : undefined })}
                  className={`${adminInput} w-28`}
                />
                <span className="text-[14px] text-graphite">Leave empty if it costs the same.</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <fieldset className="mt-5 rounded-md bg-paper p-4">
        <legend className="sr-only">Add a size</legend>
        <p className="text-[16px] font-bold">Add a size</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["name", "A size name", "S, M, XL, 11oz, A4"],
              ["measured", "Width × height", "Shown in cm and inches"],
            ] as const
          ).map(([value, title, hint]) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-white p-3 has-checked:border-cyan-ink has-checked:shadow-[inset_0_0_0_1px_var(--color-cyan-ink)] has-focus-visible:outline-2 has-focus-visible:outline-cyan"
            >
              <input type="radio" name={`${id}-kind`} checked={kind === value} onChange={() => setKind(value)} className="mt-1 size-4 accent-cyan-ink" />
              <span>
                <span className="block text-[15px] font-semibold">{title}</span>
                <span className="block text-[14px] text-graphite">{hint}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          {kind === "name" ? (
            <div>
              <label htmlFor={`${id}-size`} className={adminLabel}>
                Size
              </label>
              <input
                id={`${id}-size`}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                onKeyDown={onEnter}
                placeholder="e.g. M"
                className={`${adminInput} w-48`}
              />
            </div>
          ) : (
            <>
              <div>
                <label htmlFor={`${id}-w`} className={adminLabel}>
                  Width
                </label>
                <input
                  id={`${id}-w`}
                  type="number"
                  min={0}
                  step="0.1"
                  inputMode="decimal"
                  value={w}
                  onChange={(e) => setW(e.target.value)}
                  onKeyDown={onEnter}
                  className={`${adminInput} w-24`}
                />
              </div>
              <span aria-hidden className="pb-2.5 text-[18px] text-graphite">
                ×
              </span>
              <div>
                <label htmlFor={`${id}-h`} className={adminLabel}>
                  Height
                </label>
                <input
                  id={`${id}-h`}
                  type="number"
                  min={0}
                  step="0.1"
                  inputMode="decimal"
                  value={h}
                  onChange={(e) => setH(e.target.value)}
                  onKeyDown={onEnter}
                  className={`${adminInput} w-24`}
                />
              </div>
              <div>
                <label htmlFor={`${id}-unit`} className={adminLabel}>
                  Measured in
                </label>
                <select id={`${id}-unit`} value={unit} onChange={(e) => setUnit(e.target.value as "cm" | "in")} className={`${adminInput} w-36`}>
                  <option value="cm">Centimetres</option>
                  <option value="in">Inches</option>
                </select>
              </div>
            </>
          )}
          <button type="button" onClick={addSize} className={`h-11 rounded-md bg-ink px-5 text-[15px] font-semibold text-white hover:bg-ink/85 ${focus}`}>
            Add this size
          </button>
        </div>
        {kind === "measured" && Number(w) > 0 && Number(h) > 0 && (
          <p className="mt-2 text-[15px] text-graphite">
            Customers will see: <span className="font-semibold text-ink">{sizeLabel({ w: toInches(Number(w), unit), h: toInches(Number(h), unit) })}</span>
          </p>
        )}
        {error && (
          <p role="alert" className={adminError}>
            {error}
          </p>
        )}
        {item.sizes.length === 0 && (
          <button
            type="button"
            onClick={() => onChange(CLOTHING_SIZES.map((s) => ({ id: s.toLowerCase(), label: s })))}
            className={`mt-3 min-h-11 rounded-md border border-line bg-white px-4 text-[15px] font-semibold text-cyan-ink hover:border-cyan-ink ${focus}`}
          >
            Add clothing sizes S, M, L, XL and XXL
          </button>
        )}
      </fieldset>
    </div>
  );
}
