"use client";

import Link from "next/link";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { EditorProps } from "@/types/admin";
import type { HeroBannerSlide, HeroImageSlide, HeroSlide } from "@/types/home";
import { adminError, adminIconButton, adminInput, adminLabel, adminPanel, adminTextarea, move } from "@/utils/adminUi";
import { SITE_DEFAULTS, resetSiteContent, saveSiteContent } from "@/utils/siteContent";
import { textLink } from "@/utils/ui";
import ImagePicker from "./ImagePicker";
import PageHeader from "./PageHeader";
import SaveBar, { EditorSkeleton } from "./SaveBar";
import Switch from "./Switch";

const ACCENTS: { id: HeroBannerSlide["accent"]; label: string; swatch: string }[] = [
  { id: "cyan", label: "Blue", swatch: "#07aaf7" },
  { id: "orange", label: "Orange", swatch: "#ff6600" },
  { id: "ink", label: "Black", swatch: "#1c1e22" },
];

let key = 0;
const blankSlide = (): HeroBannerSlide => ({
  id: `slide-${Date.now()}-${key++}`,
  kind: "banner",
  kicker: "",
  title: "",
  body: "",
  cta: "Shop now",
  href: "/shop",
  art: "promo-items",
  accent: "cyan",
});

/* a picture slide starts empty; it can't be saved until it has its wide picture */
const blankPicture = (): HeroImageSlide => ({
  id: `slide-${Date.now()}-${key++}`,
  kind: "image",
  image: "",
  href: "",
});

/* hero picture sizes: wide fills the hero on computers, tall fills it on phones */
const WIDE = { width: 1920, height: 720 };
const TALL = { width: 1080, height: 1920 };

type SlidePatch = Partial<Omit<HeroBannerSlide, "kind"> & Omit<HeroImageSlide, "kind">>;
type Errors = Record<string, { title?: string; cta?: string; href?: string; image?: string }>;

const slideName = (s: HeroSlide) =>
  s.kind === "showcase" ? "Shirt showcase (try your logo)" : s.kind === "image" ? s.alt?.trim() || "Picture slide" : s.title || "New slide";

function SlidesForm({ initial }: EditorProps<HeroSlide[]>) {
  const id = useId();
  const [slides, setSlides] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = JSON.stringify(slides) !== JSON.stringify(initial);

  const update = (slideId: string, patch: SlidePatch) => {
    setSlides((list) => list.map((s) => (s.id === slideId ? ({ ...s, ...patch } as HeroSlide) : s)));
    setMessage(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    for (const s of slides) {
      if (s.kind === "image") {
        if (!s.image) next[s.id] = { image: "Add the picture for computers, or delete this slide." };
        continue;
      }
      if (s.kind !== "banner") continue;
      const err: Errors[string] = {};
      if (!s.title.trim()) err.title = "Give the slide a title.";
      if (!s.cta.trim()) err.cta = "Enter the button text.";
      if (!s.href.trim()) err.href = "Enter where the button goes, such as /shop/stickers.";
      if (Object.keys(err).length) next[s.id] = err;
    }
    setErrors(next);
    if (Object.keys(next).length) return setMessage("Fix the highlighted slides, then save.");
    if (!slides.some((s) => !s.hidden)) return setMessage("Keep at least one slide showing.");
    try {
      saveSiteContent({ heroSlides: slides });
      setMessage("Saved. The home page shows these slides now.");
    } catch {
      setMessage("Couldn't save: the pictures may be too large for this browser. Try fewer or smaller pictures.");
    }
  };

  const visible = slides.filter((s) => !s.hidden).length;

  return (
    <form noValidate onSubmit={onSubmit}>
      <PageHeader
        title="Home page"
        description="The slide banner at the top of the home page. Slides play in this order; hide one to take it off the site without deleting it."
        actions={
          <Link href="/" target="_blank" className={textLink}>
            View the home page
          </Link>
        }
      />

      <p className="mb-4 text-[15px] text-graphite">
        {slides.length} slides, {visible} showing. A picture slide is just your design, with no text added on top. A text slide
        has a title, words and a button next to a picture.
      </p>

      <ol className="flex flex-col gap-4">
        {slides.map((s, i) => {
          const err = errors[s.id] ?? {};
          const f = `${id}-${s.id}`;
          return (
            <li key={s.id} className={`${adminPanel} overflow-hidden ${s.hidden ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-center gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
                <span className="grid size-7 place-items-center rounded-full bg-ink text-[14px] font-bold text-white">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[16px] font-semibold max-sm:basis-[calc(100%-2.5rem)]">
                  {slideName(s)}
                  <span className="ml-2 font-normal text-graphite">
                    {s.kind === "image" ? "Picture slide" : s.kind === "banner" ? "Text slide" : ""}
                  </span>
                </span>
                <label className="flex items-center gap-2 text-[15px] text-graphite">
                  Show
                  <Switch checked={!s.hidden} onChange={(on) => update(s.id, { hidden: !on })} label={`Show slide ${i + 1}`} />
                </label>
                <div className="flex">
                  <button type="button" className={adminIconButton} disabled={i === 0} onClick={() => setSlides((l) => move(l, i, i - 1))} aria-label={`Move slide ${i + 1} up`}>
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 15 6-6 6 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={adminIconButton}
                    disabled={i === slides.length - 1}
                    onClick={() => setSlides((l) => move(l, i, i + 1))}
                    aria-label={`Move slide ${i + 1} down`}
                  >
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  {s.kind !== "showcase" && (
                    <button type="button" className={adminIconButton} onClick={() => setSlides((l) => l.filter((x) => x.id !== s.id))} aria-label={`Delete slide ${i + 1}`}>
                      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>

              {s.kind === "image" ? (
                <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-2">
                  <div className="sm:col-span-2 lg:col-span-2">
                    <ImagePicker
                      label="Picture for computers"
                      hint="Wide, like a billboard. Keep words away from the edges. Any size works:"
                      value={s.image || undefined}
                      onChange={(image) => update(s.id, { image: image ?? "" })}
                      {...WIDE}
                    />
                    {err.image && <p className={adminError}>{err.image}</p>}
                  </div>
                  <ImagePicker
                    label="Picture for phones (optional)"
                    hint="Tall, the shape of a WhatsApp status. Without it, phones show the whole wide picture. Any size works:"
                    value={s.mobileImage}
                    onChange={(mobileImage) => update(s.id, { mobileImage })}
                    {...TALL}
                  />
                  <div className="grid content-start gap-4">
                    <div>
                      <label htmlFor={`${f}-href`} className={adminLabel}>
                        Link <span className="font-normal text-graphite">(optional)</span>
                      </label>
                      <input
                        id={`${f}-href`}
                        value={s.href ?? ""}
                        onChange={(e) => update(s.id, { href: e.target.value })}
                        placeholder="/shop/stickers"
                        className={adminInput}
                      />
                      <p className="mt-1.5 text-[14px] text-graphite">Where people go when they tap the picture. Leave empty for no link.</p>
                    </div>
                    <div>
                      <label htmlFor={`${f}-alt`} className={adminLabel}>
                        What the picture says <span className="font-normal text-graphite">(optional)</span>
                      </label>
                      <input
                        id={`${f}-alt`}
                        value={s.alt ?? ""}
                        onChange={(e) => update(s.id, { alt: e.target.value })}
                        placeholder="30% off business cards until 8 December"
                        className={adminInput}
                      />
                      <p className="mt-1.5 text-[14px] text-graphite">Not shown on the slide. Read out to blind visitors and used as the slide's name here.</p>
                    </div>
                  </div>
                </div>
              ) : s.kind === "showcase" ? (
                <p className="px-4 py-4 text-[15px] text-graphite">
                  The T-shirt photo where visitors can try their own logo. Its words are set by the developer; you can move it or hide it here.
                </p>
              ) : (
                <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
                  <div className="grid content-start gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${f}-kicker`} className={adminLabel}>
                        Small label <span className="font-normal text-graphite">(optional)</span>
                      </label>
                      <input id={`${f}-kicker`} value={s.kicker ?? ""} onChange={(e) => update(s.id, { kicker: e.target.value })} placeholder="New, Sale, Cyber Week…" className={adminInput} />
                    </div>
                    <div>
                      <label htmlFor={`${f}-title`} className={adminLabel}>
                        Title
                      </label>
                      <input
                        id={`${f}-title`}
                        value={s.title}
                        onChange={(e) => update(s.id, { title: e.target.value })}
                        aria-invalid={!!err.title || undefined}
                        className={adminInput}
                      />
                      {err.title && <p className={adminError}>{err.title}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`${f}-body`} className={adminLabel}>
                        Text
                      </label>
                      <textarea id={`${f}-body`} rows={2} value={s.body} onChange={(e) => update(s.id, { body: e.target.value })} className={adminTextarea} />
                    </div>
                    <div>
                      <label htmlFor={`${f}-cta`} className={adminLabel}>
                        Button text
                      </label>
                      <input id={`${f}-cta`} value={s.cta} onChange={(e) => update(s.id, { cta: e.target.value })} aria-invalid={!!err.cta || undefined} className={adminInput} />
                      {err.cta && <p className={adminError}>{err.cta}</p>}
                    </div>
                    <div>
                      <label htmlFor={`${f}-href`} className={adminLabel}>
                        Button link
                      </label>
                      <input
                        id={`${f}-href`}
                        value={s.href}
                        onChange={(e) => update(s.id, { href: e.target.value })}
                        placeholder="/shop/stickers"
                        aria-invalid={!!err.href || undefined}
                        className={adminInput}
                      />
                      {err.href && <p className={adminError}>{err.href}</p>}
                    </div>
                    <fieldset className="sm:col-span-2">
                      <legend className={adminLabel}>Background colour</legend>
                      <div className="flex flex-wrap gap-2">
                        {ACCENTS.map((a) => (
                          <label
                            key={a.id}
                            className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-[15px] has-checked:border-ink has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-cyan"
                          >
                            <input type="radio" name={`${f}-accent`} checked={s.accent === a.id} onChange={() => update(s.id, { accent: a.id })} className="sr-only" />
                            <span aria-hidden className="size-4 rounded-full ring-1 ring-black/10" style={{ background: a.swatch }} />
                            {a.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>

                  <ImagePicker
                    label="Slide picture"
                    hint="Shown on the right of the slide. Any size works:"
                    value={s.image}
                    onChange={(image) => update(s.id, { image })}
                    width={1600}
                    height={1000}
                    placeholder={
                      s.art ? (
                        <div className="h-full w-full bg-ink p-2">
                          <ProductArt kind={s.art} color={s.color} />
                        </div>
                      ) : undefined
                    }
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          { label: "Add a picture slide", make: blankPicture },
          { label: "Add a text slide", make: blankSlide },
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            onClick={() => {
              setSlides((l) => [...l, b.make()]);
              setMessage(null);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-line py-4 text-[16px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink"
          >
            <span aria-hidden className="text-[21px] leading-none">+</span>
            {b.label}
          </button>
        ))}
      </div>

      <SaveBar
        dirty={dirty}
        message={message}
        onDiscard={() => {
          setSlides(initial);
          setErrors({});
          setMessage(null);
        }}
        onReset={() => {
          resetSiteContent("heroSlides");
          setSlides(SITE_DEFAULTS.heroSlides);
          setErrors({});
          setMessage("The original slides are back.");
        }}
      />
    </form>
  );
}

export default function HeroSlidesEditor() {
  const content = useLoadedSiteContent();
  if (!content) return <EditorSkeleton />;
  return <SlidesForm initial={content.heroSlides} />;
}
