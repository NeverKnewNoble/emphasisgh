"use client";

import { useId, useRef, useState } from "react";
import type { ImagePickerProps } from "@/types/admin";
import type { PhotoFit } from "@/types/site";
import { FIT_LABELS, fitImage, isPicture } from "@/utils/imageFit";
import { focus } from "@/utils/ui";

/* One picture, fitted to a fixed size as soon as it is chosen, with a choice of
   "fit the whole photo" or "fill and crop". The preview shows the exact shape it will have on the site. */
export default function ImagePicker({ value, onChange, width, height, label, hint, defaultFit = "cover", placeholder }: ImagePickerProps) {
  const id = useId();
  const original = useRef<File | null>(null);
  const [fit, setFit] = useState<PhotoFit>(defaultFit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = async (file: File, how: PhotoFit) => {
    setBusy(true);
    setError(null);
    try {
      onChange(await fitImage(file, { width, height, fit: how }));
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
    apply(file, fit);
  };

  return (
    <div className="min-w-0">
      <p className="mb-1.5 text-[14px] font-semibold">{label}</p>
      <div className="flex flex-wrap items-start gap-4">
        <div
          className="relative w-40 shrink-0 overflow-hidden rounded-md bg-paper ring-1 ring-line"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- local picture, not uploaded yet
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full">{placeholder}</div>
          )}
          {busy && <div className="absolute inset-0 grid place-items-center bg-white/70 text-[13px] font-semibold">Fitting…</div>}
        </div>

        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <label
              htmlFor={`${id}-file`}
              className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line bg-white px-3.5 text-[14px] font-semibold transition-colors hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-cyan"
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
                className={`h-10 rounded-md px-3 text-[14px] font-semibold text-graphite hover:bg-paper hover:text-ink ${focus}`}
              >
                Remove
              </button>
            )}
          </div>
          <p id={`${id}-hint`} className="text-[13px] text-graphite">
            {hint ?? "Any size works:"} fitted to {width} × {height} automatically.
          </p>
          <fieldset>
            <legend className="sr-only">How to fit the picture</legend>
            <div className="inline-flex rounded-md bg-paper p-1">
              {(Object.keys(FIT_LABELS) as PhotoFit[]).map((f) => (
                <label
                  key={f}
                  title={FIT_LABELS[f].detail}
                  className="cursor-pointer rounded px-2.5 py-1.5 text-[13px] font-semibold text-graphite transition-colors has-checked:bg-white has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-cyan"
                >
                  <input
                    type="radio"
                    name={`${id}-fit`}
                    checked={fit === f}
                    onChange={() => {
                      setFit(f);
                      if (original.current) apply(original.current, f);
                    }}
                    className="sr-only"
                  />
                  {FIT_LABELS[f].label}
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-[13px] font-semibold text-[#c8102e]">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
