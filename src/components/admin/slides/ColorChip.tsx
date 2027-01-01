"use client";

import { useEffect, useRef } from "react";
import type { SlideColorChipProps } from "@/types/admin";
import { adminError } from "@/utils/adminUi";
import ColorField from "./ColorField";

/* A small button showing one colour of the banner. It opens that colour's palette in a popover
   under it; the chip again, a click outside, or Escape closes it. The form keeps one open at a time. */
export default function ColorChip({ id, label, value, defaultColor, error, open, onOpenChange, onChange, placement = "start", onPickFromPicture }: SlideColorChipProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const popoverId = `${id}-palette`;

  /* close and give focus back to the chip (Escape, or the chip itself) */
  const closeToChip = () => {
    onOpenChange(false);
    chip.current?.focus();
  };

  // the latest callback, so the effects below run only when the popover opens or closes
  const change = useRef(onOpenChange);
  useEffect(() => {
    change.current = onOpenChange;
  });

  useEffect(() => {
    if (!open) return;
    // focus moves into the palette: the picked swatch, else the first one
    const first = panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? panel.current?.querySelector<HTMLElement>("button, input");
    first?.focus();
    // a click anywhere else closes it, leaving focus where the click put it
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) change.current(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <div
      ref={wrap}
      className="relative min-w-0"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          closeToChip();
        }
      }}
      onBlur={(e) => {
        // tabbing out of the chip and palette closes it (an OS colour window gives no element, so it stays open)
        if (open && e.relatedTarget && !wrap.current?.contains(e.relatedTarget as Node)) onOpenChange(false);
      }}
    >
      <button
        ref={chip}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (open ? closeToChip() : onOpenChange(true))}
        className={`inline-flex max-w-full cursor-pointer items-center gap-2 rounded-md border bg-white py-1 pr-2.5 pl-1 text-[14px] outline-none transition-colors hover:border-graphite/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
          error ? "border-[#c8102e]" : open ? "border-ink" : "border-line"
        }`}
      >
        <span aria-hidden style={{ backgroundColor: value || defaultColor }} className="size-6 shrink-0 rounded-full ring-1 ring-black/20 ring-inset" />
        <span className="truncate font-semibold text-ink">{label}</span>
        <span className={`shrink-0 ${value ? "font-mono uppercase" : ""} text-graphite`}>{value || "Default"}</span>
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={`shrink-0 text-graphite transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {error && (
        <p id={`${id}-error`} className={adminError}>
          {error}
        </p>
      )}
      {open && (
        <div
          ref={panel}
          id={popoverId}
          role="dialog"
          aria-label={label}
          className={`absolute top-full z-50 mt-2 w-[min(21rem,calc(100vw-2.5rem))] rounded-lg bg-white p-4 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.35)] ring-1 ring-line ${
            placement === "end" ? "right-0" : "left-0"
          }`}
        >
          <ColorField
            id={`${id}-hex`}
            label={label}
            value={value}
            defaultColor={defaultColor}
            error={error}
            onChange={onChange}
            onPickFromPicture={
              onPickFromPicture &&
              (() => {
                // closed first, so the click on the picture isn't also a click outside the palette
                onOpenChange(false);
                onPickFromPicture();
              })
            }
          />
        </div>
      )}
    </div>
  );
}
