"use client";

import { useId, useRef, useState } from "react";
import type { ImagePickerProps } from "@/types/admin";
import type { PhotoFit } from "@/types/site";
import { FIT_LABELS, fitImage, isPicture, shrinkImage } from "@/utils/imageFit";
import { isPendingPicture } from "@/utils/pictures";
import { notify } from "@/utils/toast";
import { focus } from "@/utils/ui";
import PositionFrame from "./PositionFrame";

/* One picture, fitted to a fixed size as soon as it is chosen, with a choice of
   "fit the whole photo" or "fill and crop". The preview shows the exact shape it will have on the site.
   Nothing is uploaded here: a chosen or re-fitted picture stays in the page (a data: URL) until
   the form is saved, which uploads it (usePendingPictures). So trying pictures and fits costs no storage.
   With keepShape the picture itself is never cropped: the fit and the part that shows are settings the
   form saves, so they can be changed at any time without choosing the picture again. */
export default function ImagePicker({
  value,
  onChange,
  width,
  height,
  label,
  hint,
  defaultFit = "cover",
  placeholder,
  keepShape,
  fit: savedFit,
  onFitChange,
  position,
  onPositionChange,
  fillColor,
  onPick,
  onPickCancel,
}: ImagePickerProps) {
  const id = useId();
  const original = useRef<File | null>(null);
  const [chosenFit, setFit] = useState<PhotoFit>(defaultFit);
  const fit = keepShape ? (savedFit ?? (value ? "cover" : defaultFit)) : chosenFit;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = isPendingPicture(value);

  const apply = async (file: File, how: PhotoFit) => {
    setBusy(true);
    setError(null);
    try {
      if (keepShape) {
        onChange(await shrinkImage(file, keepShape));
        // saved with the picture, so it never depends on a default; a new picture starts centred
        onFitChange?.(how);
        onPositionChange?.(undefined);
      } else onChange(await fitImage(file, { width, height, fit: how }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That picture couldn't be used.");
    } finally {
      setBusy(false);
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isPicture(file)) return setError("Choose a JPG, PNG or WebP picture.");
    original.current = file;
    // an older picture with no saved fit shows as "cover"; the one replacing it starts on the default
    void apply(file, keepShape ? (savedFit ?? defaultFit) : fit);
  };

  /* a saved picture was fitted when it was uploaded; refitting needs the original file again */
  const onFit = (f: PhotoFit) => {
    if (keepShape) return onFitChange?.(f);
    setFit(f);
    if (original.current) return void apply(original.current, f);
    if (value)
      notify.info("Choose the picture again to change how it fits", {
        id: `${id}-fit`,
        description: `Upload it once more with “${FIT_LABELS[f].label}” picked, then save your changes.`,
      });
  };

  const movable = !!(keepShape && onPositionChange && value);

  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[15px] font-semibold">{label}</p>
      <div className="flex flex-wrap items-start gap-4">
        <div
          className={`relative shrink-0 overflow-hidden rounded-md bg-paper ring-1 ring-line ${width > height * (keepShape ? 1 : 2) ? "w-full max-w-md" : "w-40"}`}
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {movable ? (
            <PositionFrame src={value!} fit={fit} position={position} fillColor={fillColor} label={label} onChange={onPositionChange!} onPick={onPick} onPickCancel={onPickCancel} />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded picture or local preview
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full">{placeholder}</div>
          )}
          {busy && (
            <div className="absolute inset-0 grid place-items-center bg-white/70 text-[14px] font-semibold">
              Fitting…
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <label
              htmlFor={`${id}-file`}
              className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line bg-white px-3.5 text-[15px] font-semibold transition-colors hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-cyan"
            >
              {value ? "Replace picture" : "Upload picture"}
              <input id={`${id}-file`} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} className="sr-only" aria-describedby={`${id}-hint`} />
            </label>
            {value && (
              <button
                type="button"
                onClick={() => {
                  original.current = null;
                  onChange(undefined);
                }}
                className={`h-10 rounded-md px-3 text-[15px] font-semibold text-graphite hover:bg-paper hover:text-ink ${focus}`}
              >
                Remove
              </button>
            )}
          </div>
          <p id={`${id}-hint`} className="text-[14px] text-graphite">
            {keepShape ? hint : `${hint ?? "Any size works:"} fitted to ${width} × ${height} automatically.`}
          </p>
          {/* keepShape without onFitChange: the picture always fills its frame, so there is nothing to choose */}
          {(!keepShape || onFitChange) && (
            <fieldset>
              <legend className="sr-only">How to fit the picture</legend>
              <div className="inline-flex rounded-md bg-paper p-1">
                {(Object.keys(FIT_LABELS) as PhotoFit[]).map((f) => (
                  <label
                    key={f}
                    title={keepShape && f === "contain" ? "Nothing is cut off; a plain colour fills the space beside it." : FIT_LABELS[f].detail}
                    className="cursor-pointer rounded px-2.5 py-1.5 text-[14px] font-semibold text-graphite transition-colors has-checked:bg-white has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-cyan"
                  >
                    <input
                      type="radio"
                      name={`${id}-fit`}
                      checked={fit === f}
                      onChange={() => onFit(f)}
                      className="sr-only"
                    />
                    {FIT_LABELS[f].label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {movable && onPick && (
            <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-semibold text-ink">
              Click a colour in the picture to use it.
              <button type="button" onClick={onPickCancel} className={`rounded-sm text-cyan-ink hover:underline ${focus}`}>
                Cancel
              </button>
            </p>
          )}
          {movable && !onPick && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-graphite">
              Drag the picture to choose the part that shows.
              {position && (
                <button type="button" onClick={() => onPositionChange!(undefined)} className={`rounded-sm font-semibold text-cyan-ink hover:underline ${focus}`}>
                  Centre it
                </button>
              )}
            </p>
          )}
          {pending && !busy && (
            <p role="status" className="rounded-md border border-orange/40 bg-orange/10 px-3 py-2 text-[14px] font-semibold text-[#b34700]">
              Save changes to apply this picture.
            </p>
          )}
          {error && (
            <p role="alert" className="text-[14px] font-semibold text-[#c8102e]">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
