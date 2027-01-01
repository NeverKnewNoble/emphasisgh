"use client";

import { useEffect, useRef, useState } from "react";
import type { BannerPreviewProps, BannerPreviewSheetProps } from "@/types/admin";
import { buttonAlign, partAlign, slideCardVars, slidePicture } from "@/utils/slides";

/* A rough look at the banner with its text card on the left of the wide picture, in the chosen
   colours and alignment, with the picture fitted as chosen. The home page draws the real one; this only helps the admin judge the words.
   Long words scroll inside the card, as they do on computers. */
export default function BannerPreview({ slide }: BannerPreviewProps) {
  const title = slide.title?.trim();
  const { fit, position, fill } = slidePicture(slide.style, "wide");
  return (
    <figure className="grid content-start gap-2">
      <figcaption className="text-[14px] font-semibold text-graphite">Preview</figcaption>
      <div className="relative aspect-1440/416 overflow-hidden rounded-md bg-paper ring-1 ring-line">
        {slide.image && (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview, possibly a picture not uploaded yet
          <img src={slide.image} alt="" className="absolute inset-0 h-full w-full" style={{ objectFit: fit, objectPosition: position, backgroundColor: fill }} />
        )}
        {title ? (
          <div className="absolute inset-y-[5%] left-[4%] flex w-[46%] items-center">
            <div
              style={slideCardVars(slide.style)}
              className={`flex max-h-full w-full flex-col gap-1 overflow-y-auto overscroll-contain rounded-md px-3 py-2 text-(--title) wrap-break-word [scrollbar-color:color-mix(in_srgb,currentColor_35%,transparent)_transparent] scrollbar-thin ${slide.style?.noCard ? "" : "bg-(--card)"}`}
            >
              {slide.kicker?.trim() && (
                <p className={`w-full text-[10px] font-semibold tracking-wide text-(--kicker) uppercase ${partAlign(slide.style, "kicker").text}`}>{slide.kicker}</p>
              )}
              <p className={`w-full text-[14px] leading-tight font-bold ${partAlign(slide.style, "title").text}`}>{title}</p>
              {slide.body?.trim() && (
                <p className={`w-full text-[10px] leading-snug whitespace-pre-line text-(--body) ${partAlign(slide.style, "body").text}`}>{slide.body}</p>
              )}
              {slide.cta?.trim() && (
                <span className={`mt-1.5 mb-1 w-fit shrink-0 rounded-full bg-(--button) px-2.5 py-1 text-[10px] font-semibold text-(--button-text) ${buttonAlign(slide.style)}`}>
                  {slide.cta}
                </span>
              )}
            </div>
          </div>
        ) : (
          !slide.image && <p className="absolute inset-0 grid place-items-center text-[13px] text-graphite">Add a picture or a heading to see the banner</p>
        )}
      </div>
      <p className="text-[13px] text-graphite">The banner on a computer. Wider or narrower screens show a little more or less at the edges.</p>
      {!title && slide.image && <p className="text-[13px] text-graphite">Picture-only banner: add a heading to show the text card.</p>}
    </figure>
  );
}

/* Phones and tablets: the preview can't sit beside the fields, so a floating button (above the
   save bar) opens it in a sheet. Escape or the close button shuts it. */
export function BannerPreviewSheet({ slide }: BannerPreviewSheetProps) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    // the window widening to computer size shows the preview beside the fields, so the sheet closes
    const wide = window.matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, [open]);

  return (
    <>
      <button
        ref={opener}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="fixed right-5 bottom-24 z-20 inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,0,0,0.5)] outline-none hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan lg:hidden"
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Preview
      </button>
      {/* Escape closes a modal dialog by itself; onClose keeps the state in step and returns focus */}
      <dialog
        ref={dialog}
        aria-label="Banner preview"
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onClick={(e) => {
          // a tap on the dimmed backdrop (the dialog itself, outside the sheet) closes it
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="m-0 mt-auto max-h-[85vh] w-full max-w-none rounded-t-2xl bg-white p-0 backdrop:bg-black/50 sm:m-auto sm:max-w-xl sm:rounded-2xl lg:hidden"
      >
        {open && (
          <div className="grid gap-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-bold text-ink">Banner preview</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                autoFocus
                className="grid size-9 cursor-pointer place-items-center rounded-md text-graphite outline-none hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
              >
                <span className="sr-only">Close preview</span>
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <BannerPreview slide={slide} />
          </div>
        )}
      </dialog>
    </>
  );
}
