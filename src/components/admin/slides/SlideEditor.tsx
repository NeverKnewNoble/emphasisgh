"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import type { HeroBannerSlide, HeroImageSlide, HeroSlide } from "@/types/home";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { textLink } from "@/utils/ui";
import { AddedNote, ItemMissing, ItemPage, saveList, upsert, useSiteList } from "../collection/ItemPage";
import ImagePicker from "../ImagePicker";
import { EditorSkeleton } from "../SaveBar";
import Switch from "../Switch";
import { ACCENTS, slideKindLabel, slideName } from "./slideUtils";

const BACK = { href: "/admin/home-page", label: "All slides" };

/* hero picture sizes: wide fills the hero on computers, tall fills it on phones */
const WIDE = { width: 1920, height: 720 };
const TALL = { width: 1080, height: 1920 };

const blankBanner = (): HeroBannerSlide => ({
  id: `slide-${Date.now()}`,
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
const blankPicture = (): HeroImageSlide => ({ id: `slide-${Date.now()}`, kind: "image", image: "", href: "" });

type Editable = HeroBannerSlide | HeroImageSlide;
type SlidePatch = Partial<Omit<HeroBannerSlide, "kind"> & Omit<HeroImageSlide, "kind">>;

function SlideForm({ initial, isNew, all }: { initial: Editable; isNew: boolean; all: HeroSlide[] }) {
  const id = useId();
  const router = useRouter();
  const [slide, setSlide] = useState<Editable>(initial);
  const [saved, setSaved] = useState<Editable>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(slide) !== JSON.stringify(saved);

  const set = (patch: SlidePatch) => {
    setSlide((s) => ({ ...s, ...patch }) as Editable);
    setMessage(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (slide.kind === "image") {
      if (!slide.image) next.image = "Add the picture for computers.";
    } else {
      if (!slide.title.trim()) next.title = "Give the slide a title.";
      if (!slide.cta.trim()) next.cta = "Enter the button text.";
      if (!slide.href.trim()) next.href = "Enter where the button goes, such as /shop/stickers.";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const list = upsert(all, slide as HeroSlide);
    if (!list.some((s) => !s.hidden)) return setMessage("Keep at least one slide showing.");
    const failed = saveList("heroSlides", list);
    if (failed) return setMessage(failed);
    if (isNew) return router.replace(`/admin/home-page/${slide.id}?added=1`);
    setSaved(slide);
    setMessage("Saved. The home page shows this slide now.");
  };

  const position = all.findIndex((s) => s.id === slide.id) + 1;

  return (
    <ItemPage
      back={BACK}
      noun="slide"
      title={isNew ? `Add a ${slide.kind === "image" ? "picture" : "text"} slide` : slideName(saved)}
      description={isNew ? "New slides play last; move them on the slides page." : `${slideKindLabel(saved)}, number ${position} in the order.`}
      actions={
        <Link href="/" target="_blank" className={textLink}>
          View the home page
        </Link>
      }
      dirty={dirty}
      message={message}
      onSubmit={onSubmit}
      onDiscard={() => {
        if (isNew) return router.push(BACK.href);
        setSlide(saved);
        setErrors({});
        setMessage(null);
      }}
      onDelete={
        isNew
          ? undefined
          : () => {
              const list = all.filter((s) => s.id !== slide.id);
              if (!list.some((s) => !s.hidden)) return setMessage("Keep at least one slide showing.");
              const failed = saveList("heroSlides", list);
              if (failed) return setMessage(failed);
              router.push(BACK.href);
            }
      }
    >
      <div className={`${adminPanel} mb-6 flex items-center gap-3 px-5 py-4 text-[15px] font-semibold`}>
        <Switch checked={!slide.hidden} onChange={(on) => set({ hidden: !on })} label="Show this slide on the home page" />
        Show this slide on the home page
      </div>

      {slide.kind === "image" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-label="Picture for computers" className={`${adminPanel} p-5 lg:col-span-2`}>
            <div id={`${id}-image`} tabIndex={-1}>
              <ImagePicker
                label="Picture for computers"
                hint="Wide, like a billboard. Keep words away from the edges. Any size works:"
                value={slide.image || undefined}
                onChange={(image) => set({ image: image ?? "" })}
                {...WIDE}
              />
            </div>
            {errors.image && <p className={adminError}>{errors.image}</p>}
          </section>
          <section aria-label="Picture for phones" className={`${adminPanel} p-5`}>
            <ImagePicker
              label="Picture for phones (optional)"
              hint="Tall, the shape of a WhatsApp status. Without it, phones show the whole wide picture. Any size works:"
              value={slide.mobileImage}
              onChange={(mobileImage) => set({ mobileImage })}
              {...TALL}
            />
          </section>
          <section aria-label="Link and description" className={`${adminPanel} grid content-start gap-4 p-5`}>
            <div>
              <label htmlFor={`${id}-href`} className={adminLabel}>
                Link <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input id={`${id}-href`} value={slide.href ?? ""} onChange={(e) => set({ href: e.target.value })} placeholder="/shop/stickers" className={adminInput} />
              <p className="mt-1.5 text-[14px] text-graphite">Where people go when they tap the picture. Leave empty for no link.</p>
            </div>
            <div>
              <label htmlFor={`${id}-alt`} className={adminLabel}>
                What the picture says <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input
                id={`${id}-alt`}
                value={slide.alt ?? ""}
                onChange={(e) => set({ alt: e.target.value })}
                placeholder="30% off business cards until 8 December"
                className={adminInput}
              />
              <p className="mt-1.5 text-[14px] text-graphite">Not shown on the slide. Read out to blind visitors and used as the slide&apos;s name here.</p>
            </div>
          </section>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <section aria-label="Slide text" className={`${adminPanel} grid content-start gap-4 p-5 sm:grid-cols-2`}>
            <div>
              <label htmlFor={`${id}-kicker`} className={adminLabel}>
                Small label <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input id={`${id}-kicker`} value={slide.kicker ?? ""} onChange={(e) => set({ kicker: e.target.value })} placeholder="New, Sale, Deals…" className={adminInput} />
            </div>
            <div>
              <label htmlFor={`${id}-title`} className={adminLabel}>
                Title
              </label>
              <input id={`${id}-title`} value={slide.title} onChange={(e) => set({ title: e.target.value })} aria-invalid={!!errors.title || undefined} className={adminInput} />
              {errors.title && <p className={adminError}>{errors.title}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-body`} className={adminLabel}>
                Text
              </label>
              <textarea id={`${id}-body`} rows={3} value={slide.body} onChange={(e) => set({ body: e.target.value })} className={adminTextarea} />
            </div>
            <div>
              <label htmlFor={`${id}-cta`} className={adminLabel}>
                Button text
              </label>
              <input id={`${id}-cta`} value={slide.cta} onChange={(e) => set({ cta: e.target.value })} aria-invalid={!!errors.cta || undefined} className={adminInput} />
              {errors.cta && <p className={adminError}>{errors.cta}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-href`} className={adminLabel}>
                Button link
              </label>
              <input
                id={`${id}-href`}
                value={slide.href}
                onChange={(e) => set({ href: e.target.value })}
                placeholder="/shop/stickers"
                aria-invalid={!!errors.href || undefined}
                className={adminInput}
              />
              {errors.href && <p className={adminError}>{errors.href}</p>}
            </div>
            <fieldset className="sm:col-span-2">
              <legend className={adminLabel}>Background colour</legend>
              <div className="flex flex-wrap gap-2">
                {ACCENTS.map((a) => (
                  <label
                    key={a.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-[15px] has-checked:border-ink has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-cyan"
                  >
                    <input type="radio" name={`${id}-accent`} checked={slide.accent === a.id} onChange={() => set({ accent: a.id })} className="sr-only" />
                    <span aria-hidden className="size-4 rounded-full ring-1 ring-black/10" style={{ background: a.swatch }} />
                    {a.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section aria-label="Slide picture" className={`${adminPanel} p-5`}>
            <ImagePicker
              label="Slide picture"
              hint="Shown on the right of the slide. Any size works:"
              value={slide.image}
              onChange={(image) => set({ image })}
              width={1600}
              height={1000}
              placeholder={
                slide.art ? (
                  <div className="h-full w-full bg-ink p-2">
                    <ProductArt kind={slide.art} color={slide.color} />
                  </div>
                ) : undefined
              }
            />
          </section>
        </div>
      )}
    </ItemPage>
  );
}

/* The admin page of one hero slide; for a new slide pass newKind instead of slideId */
export default function SlideEditor({ slideId, added, newKind }: { slideId?: string; added?: boolean; newKind?: "image" | "banner" }) {
  const all = useSiteList("heroSlides");
  if (!all) return <EditorSkeleton />;
  if (!slideId) return <SlideForm initial={newKind === "banner" ? blankBanner() : blankPicture()} isNew all={all} />;
  const slide = all.find((s) => s.id === slideId);
  /* the shirt showcase has nothing to edit: it is moved and hidden from the slides page */
  if (!slide || slide.kind === "showcase") return <ItemMissing back={BACK} noun="slide" />;
  return (
    <>
      <AddedNote show={added} noun="slide" />
      <SlideForm key={slide.id} initial={slide} isNew={false} all={all} />
    </>
  );
}
