"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { HeroShowcaseProps } from "@/types/home";
import { focus } from "@/utils/ui";

const MAX_BYTES = 5 * 1024 * 1024;

/* Photo of the shirt with a logo printed on its chest.
   The photo keeps its own proportions inside a box that is placed by the shirt's centre,
   so the print stays on the chest at every screen size. */
export default function HeroShowcase({ content }: HeroShowcaseProps) {
  const id = useId();
  const { photo } = content;
  const [upload, setUpload] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // free the previous preview when it's replaced or the page closes
  useEffect(() => () => (upload ? URL.revokeObjectURL(upload.url) : undefined), [upload]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file, like a PNG, JPG or SVG.");
    if (file.size > MAX_BYTES) return setError("That file is over 5 MB. Try a smaller copy of your logo.");
    setError(null);
    setUpload({ url: URL.createObjectURL(file), name: file.name });
  };

  const aspect = photo.width / photo.height;
  const { print } = photo;

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#171719] text-white lg:h-[clamp(36rem,calc(100svh-8.25rem),52rem)]">
      {/* Stage: the photo, sized off the stage height and placed by the shirt's centre */}
      <div
        className="relative aspect-[4/5] w-full [container-type:size] [--fx:0.5] [--w:150cqh] sm:aspect-[16/11] lg:absolute lg:inset-0 lg:aspect-auto lg:[--fx:0.7] lg:[--w:152cqh]"
      >
        <div
          className="absolute lg:[mask-image:linear-gradient(to_right,transparent,black_22%)]"
          style={{
            width: "var(--w)",
            aspectRatio: `${photo.width} / ${photo.height}`,
            left: `calc(var(--fx) * 100cqw - ${photo.shirtX} * var(--w))`,
            top: `calc(50cqh - var(--w) / ${aspect} / 2)`,
          }}
        >
          <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 1024px) 110vw, 160vw" className="object-cover" />
          {/* the print: multiply lets the fabric's folds and shading show through, like real ink */}
          <div
            key={upload?.url ?? "ours"}
            className="animate-print-in absolute flex flex-col items-center gap-[6%] opacity-95 mix-blend-multiply"
            style={{ left: `${(print.x - print.width / 2) * 100}%`, top: `${print.y * 100}%`, width: `${print.width * 100}%` }}
          >
            {upload ? (
              <img src={upload.url} alt={`Your logo, ${upload.name}, printed on the shirt`} className="aspect-square w-full object-contain object-top" />
            ) : (
              <>
                <span className="sr-only">EMFARSIS logo printed on the shirt</span>
                {content.logo.map((part) => (
                  <img key={part.src} src={part.src} alt="" style={{ width: `${part.scale * 100}%` }} />
                ))}
              </>
            )}
          </div>
        </div>
        {/* darken the bottom edge on small screens so the photo runs into the text */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-[#171719] to-transparent lg:hidden" />
      </div>

      <div className="relative z-10 lg:flex lg:h-full lg:items-center">
        <div className="mx-auto w-full max-w-360 px-5 pb-14 lg:px-10 lg:pb-0">
          <div className="max-w-[34rem]">
            <h1
              id="hero-title"
              className="font-display text-[clamp(2.6rem,6.4vw,5.2rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance"
            >
              {content.title}
            </h1>
            <p className="mt-6 max-w-[42ch] text-[clamp(1.05rem,1.35vw,1.2rem)] leading-relaxed text-white/75">{content.body}</p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {upload ? (
                <Link
                  href={content.orderHref}
                  className={`inline-flex items-center justify-center whitespace-nowrap rounded-full bg-orange px-8 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-[#e65c00] ${focus}`}
                >
                  Order printed T-shirts
                </Link>
              ) : (
                <Link
                  href="/shop"
                  className={`inline-flex items-center justify-center whitespace-nowrap rounded-full bg-orange px-8 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-[#e65c00] ${focus}`}
                >
                  Shop all products
                </Link>
              )}

              <input
                ref={fileRef}
                id={`${id}-logo`}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={onFile}
                aria-describedby={`${id}-logo-note`}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-white/35 px-7 py-4 text-[16px] font-semibold transition-colors hover:border-white hover:bg-white/5 ${focus}`}
              >
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                </svg>
                {upload ? "Try another logo" : "Try your logo"}
              </button>
            </div>

            <p id={`${id}-logo-note`} role="status" className="mt-4 text-[14px] text-white/55">
              {error ? (
                <span className="font-semibold text-orange">{error}</span>
              ) : upload ? (
                <>
                  Your logo is on the shirt. It stays on your device.{" "}
                  <button type="button" onClick={() => setUpload(null)} className={`rounded-sm font-semibold text-white underline underline-offset-4 ${focus}`}>
                    Show our logo again
                  </button>
                </>
              ) : (
                "PNG, JPG or SVG. Your logo stays on your device."
              )}
            </p>

            <ul className="mt-10 flex flex-col gap-2.5 border-t border-white/15 pt-6 text-[15px] text-white/80">
              {content.facts.map((fact) => (
                <li key={fact} className="flex items-center gap-2.5">
                  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-cyan">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                  {fact}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
