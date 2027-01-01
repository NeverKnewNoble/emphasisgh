"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PhotoCropDialogProps } from "@/types/account";
import type { CropSquare, PictureSize } from "@/types/site";
import { cropImage, cropSides, keepInside, startSquare } from "@/utils/imageFit";
import { focus, ghostButton, primaryButton } from "@/utils/ui";

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/* Lines a chosen photo up in the circle before it is uploaded: drag or arrow keys to move it, a
   slider to zoom. What shows in the frame is the square of the photo that gets saved. */
export default function PhotoCropDialog({ file, onDone, onCancel }: PhotoCropDialogProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ px: number; py: number; from: CropSquare } | null>(null);
  /* the photo's own size and the square showing, once it has loaded */
  const [crop, setCrop] = useState<{ photo: PictureSize; square: CropSquare } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (img.current) img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  /* moves the picture dx, dy screen pixels from a starting square */
  const move = (from: CropSquare, dx: number, dy: number) => {
    if (!crop || !frame.current) return;
    const perPixel = from.side / frame.current.clientWidth;
    setCrop({ photo: crop.photo, square: keepInside(crop.photo, { x: from.x - dx * perPixel, y: from.y - dy * perPixel, side: from.side }) });
  };

  /* the slider runs 0 to 100 in even steps of closeness, and zooms around the middle of the circle */
  const sides = crop && cropSides(crop.photo);
  const canZoom = sides !== null && sides.min < sides.max;
  const level = crop && canZoom ? Math.round((Math.log(sides.max / crop.square.side) / Math.log(sides.max / sides.min)) * 100) : 0;
  const zoomTo = (value: number) => {
    if (!crop || !sides) return;
    const { x, y, side } = crop.square;
    const next = sides.max * (sides.min / sides.max) ** (value / 100);
    setCrop({ photo: crop.photo, square: keepInside(crop.photo, { x: x + (side - next) / 2, y: y + (side - next) / 2, side: next }) });
  };

  const save = async () => {
    if (!crop) return;
    setSaving(true);
    setError(null);
    try {
      const blob = await (await fetch(await cropImage(file, crop.square))).blob();
      if (!dialog.current?.open) return; // cancelled while it was being cut
      const base = file.name.replace(/\.[^.]+$/, "") || "photo";
      onDone(new File([blob], `${base}.jpg`, { type: "image/jpeg" }));
    } catch (err) {
      setError(`Couldn’t crop this photo: ${err instanceof Error ? err.message : String(err)}`);
      setSaving(false);
    }
  };

  const percent = (n: number) => (crop ? `${(n / crop.square.side) * 100}%` : undefined);

  return (
    // Cancel and Escape both close the dialog, and closing it is what cancels
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onClose={onCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-5 text-ink backdrop:bg-black/50"
    >
      <div className="grid gap-4">
        <div>
          <h2 id={`${id}-title`} className="text-[17px] font-bold">
            Position your photo
          </h2>
          <p id={`${id}-help`} className="mt-1 text-[14px] leading-normal text-graphite">
            Drag the photo so your head and shoulders fill the circle.
          </p>
        </div>

        <div
          ref={frame}
          role="group"
          tabIndex={0}
          aria-label="Your photo. Use the arrow keys to move it."
          aria-describedby={`${id}-help`}
          className={`relative mx-auto size-64 cursor-grab touch-none overflow-hidden rounded-full bg-paper ring-1 ring-line select-none active:cursor-grabbing ${focus}`}
          onPointerDown={(e) => {
            if (!crop || !e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, from: crop.square };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d && e.isPrimary) move(d.from, e.clientX - d.px, e.clientY - d.py);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const k = KEYS[e.key];
            if (!k || !crop) return;
            e.preventDefault();
            move(crop.square, k[0] * 8, k[1] * 8);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the chosen file; its address is set in the effect above */}
          <img
            ref={img}
            alt=""
            draggable={false}
            onLoad={(e) => {
              const photo = { width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight };
              setCrop({ photo, square: startSquare(photo) });
            }}
            onError={() => setError("This file couldn’t be read as a picture. Choose another one.")}
            className={`absolute max-w-none ${crop ? "" : "invisible"}`}
            style={crop ? { width: percent(crop.photo.width), height: percent(crop.photo.height), left: percent(-crop.square.x), top: percent(-crop.square.y) } : undefined}
          />
        </div>

        <div className="grid gap-1">
          <label htmlFor={`${id}-zoom`} className="text-[14px] font-semibold">
            Zoom
          </label>
          <input
            id={`${id}-zoom`}
            type="range"
            min={0}
            max={100}
            value={level}
            disabled={!canZoom}
            onChange={(e) => zoomTo(Number(e.currentTarget.value))}
            className={`h-8 w-full cursor-pointer rounded-sm accent-ink disabled:cursor-not-allowed disabled:opacity-50 ${focus}`}
          />
          {crop && !canZoom && <p className="text-[13px] text-graphite">This photo is too small to zoom in without going blurry.</p>}
        </div>

        {error && (
          <p role="alert" className="text-[14px] leading-normal font-semibold text-[#c8102e]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className={`cursor-pointer ${ghostButton}`}>
            Cancel
          </button>
          <button type="button" disabled={!crop || saving} onClick={() => void save()} className={`cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${primaryButton}`}>
            {saving ? "Saving…" : "Save photo"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
