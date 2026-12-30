"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { heroSlidesCollection } from "@/queries/admin";
import { adminHeroSlidesService } from "@/services";
import type { BannerPreviewProps, Editable, SlideEditorProps, SlideFormProps, SlidePatch, SlideTextFieldProps } from "@/types/admin";
import { isNotFound, saveFailure } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { isPendingPicture } from "@/utils/pictures";
import type { HeroSlideColorKey, HeroSlideStyle } from "@/types/home";
import { blankPicture, SLIDE_DEFAULTS, slideAlign, slideCardVars, slideKindLabel, slideName, toSlideInput } from "@/utils/slides";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import ItemNotFound from "@/components/empty-state/admin/ItemNotFound";
import { AddedNote, ItemPage, QueryErrorNote } from "../collection/ItemPage";
import ImagePicker from "../ImagePicker";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";
import Switch from "../Switch";
import AlignField from "./AlignField";
import ColorField from "./ColorField";

const BACK = { href: "/admin/home-page", label: "All banners" };

/* the colour fields of the text card, in the order they appear on it */
const COLOURS: { key: HeroSlideColorKey; label: string }[] = [
  { key: "cardColor", label: "Card colour" },
  { key: "kickerColor", label: "Small line colour" },
  { key: "titleColor", label: "Heading colour" },
  { key: "bodyColor", label: "Text colour" },
  { key: "buttonColor", label: "Button colour" },
  { key: "buttonTextColor", label: "Button text colour" },
];

/* banner picture sizes: wide fills the hero on computers, tall fills it on phones */
const WIDE = { width: 1920, height: 720 };
const TALL = { width: 1080, height: 1920 };

/* One optional line of the banner's text card; an empty box saves as no text */
function TextField({ id, label, value, placeholder, multiline, error, onChange }: SlideTextFieldProps) {
  const common = {
    id,
    value: value ?? "",
    placeholder,
    "aria-invalid": !!error || undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
  return (
    <div>
      <label htmlFor={id} className={adminLabel}>
        {label}
      </label>
      {multiline ? (
        <textarea {...common} rows={6} onChange={(e) => onChange(e.target.value)} className={`${adminTextarea} min-h-32 resize-y`} />
      ) : (
        <input {...common} onChange={(e) => onChange(e.target.value)} className={adminInput} />
      )}
      {error && (
        <p id={`${id}-error`} className={adminError}>
          {error}
        </p>
      )}
    </div>
  );
}

/* A rough look at the banner with its text card on the left of the wide picture, in the chosen
   colours and alignment. The home page draws the real one; this only helps the admin judge the words.
   Long words scroll inside the card, as they do on computers. */
function BannerPreview({ slide }: BannerPreviewProps) {
  const title = slide.title?.trim();
  const align = slideAlign(slide.style);
  return (
    <figure className="grid content-start gap-2">
      <figcaption className="text-[14px] font-semibold text-graphite">Preview</figcaption>
      <div className="relative aspect-[1920/720] overflow-hidden rounded-md bg-paper ring-1 ring-line">
        {slide.image && (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview, possibly a picture not uploaded yet
          <img src={slide.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {title ? (
          <div className="absolute inset-y-[8%] left-[4%] flex w-[46%] items-center">
            <div
              style={slideCardVars(slide.style)}
              className={`flex max-h-full w-full flex-col ${align.items} ${align.text} gap-1 overflow-y-auto overscroll-contain rounded-md bg-(--card) px-3 pt-3 pb-4 text-(--title) wrap-break-word [scrollbar-color:color-mix(in_srgb,currentColor_35%,transparent)_transparent] [scrollbar-width:thin]`}
            >
              {slide.kicker?.trim() && <p className="w-full text-[10px] font-semibold tracking-wide text-(--kicker) uppercase">{slide.kicker}</p>}
              <p className="w-full text-[14px] leading-tight font-bold">{title}</p>
              {slide.body?.trim() && <p className="w-full text-[10px] leading-snug whitespace-pre-line text-(--body)">{slide.body}</p>}
              {slide.cta?.trim() && (
                <span className="mt-1.5 mb-1 w-fit shrink-0 rounded-full bg-(--button) px-2.5 py-1 text-[10px] font-semibold text-(--button-text)">{slide.cta}</span>
              )}
            </div>
          </div>
        ) : (
          !slide.image && <p className="absolute inset-0 grid place-items-center text-[13px] text-graphite">Add a picture or a heading to see the banner</p>
        )}
      </div>
      {!title && slide.image && <p className="text-[13px] text-graphite">Picture-only banner: add a heading to show the text card.</p>}
    </figure>
  );
}

function SlideForm({ initial, isNew, all }: SlideFormProps) {
  const id = useId();
  const router = useRouter();
  const writes = useCollectionWrites(heroSlidesCollection.keys, adminHeroSlidesService);
  const pictures = usePendingPictures("slide_image");
  const toastId = `${id}-save`;
  const [slide, setSlide] = useState<Editable>(initial);
  const [saved, setSaved] = useState<Editable>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(slide) !== JSON.stringify(saved);

  const set = (patch: SlidePatch) => {
    setSlide((s) => ({ ...s, ...patch }));
    setMessage(null);
  };

  /* one colour or the alignment of the text card; a style with nothing set is no style */
  const setStyle = (patch: HeroSlideStyle) =>
    setSlide((s) => {
      const next = Object.fromEntries(Object.entries({ ...s.style, ...patch }).filter(([, v]) => v !== undefined)) as HeroSlideStyle;
      return { ...s, style: Object.keys(next).length ? next : undefined };
    });

  const viewHome = { label: "View on home page", onClick: () => window.open("/", "_blank", "noopener") };

  /* Pictures chosen since the last save go to storage first. Their addresses go back into the
     form (and into `ready`, which "Try again" saves), so a failed save never uploads them twice. */
  const save = async (draft: Editable) => {
    let ready = draft;
    try {
      if (isPendingPicture(draft.image) || isPendingPicture(draft.mobileImage)) {
        notify.loading("Uploading picture…", { id: toastId });
        ready = { ...ready, image: (await pictures.upload(draft.image, "banner")) ?? "" };
        ready = { ...ready, mobileImage: await pictures.upload(draft.mobileImage, "banner-phone") };
        const done = ready;
        setSlide((s) => ({
          ...s,
          image: s.image === draft.image ? done.image : s.image,
          mobileImage: s.mobileImage === draft.mobileImage ? done.mobileImage : s.mobileImage,
        }));
      }
      const body = toSlideInput(ready);
      const result = isNew ? await writes.create.mutateAsync(body) : await writes.update.mutateAsync({ id: ready.id, patch: body });
      notify.success(isNew ? "Banner added" : "Changes saved", {
        id: toastId,
        description: result.hidden ? `${slideName(result)} is hidden from the home page` : slideName(result),
        action: result.hidden ? undefined : viewHome,
      });
      if (isNew) return router.replace(`/admin/home-page/${result.id}?added=1`);
      /* the editor only opens banner pictures */
      if (result.kind === "image") {
        setSaved(result);
        setSlide(result);
      }
      setMessage("Saved. The home page shows this banner now.");
    } catch (err) {
      const failed = saveFailure(err);
      setErrors(failed.fields);
      setMessage(failed.message);
      const first = Object.keys(failed.fields)[0];
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      /* field errors stay next to their fields; the toast points at them */
      if (first) notify.error(err, { id: toastId, title: "Check the highlighted fields" });
      else notify.error(err, { id: toastId, title: isNew ? "Couldn’t add the banner" : "Couldn’t save your changes", retry: () => void save(ready) });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pictures.isUploading || writes.create.isPending || writes.update.isPending) return;
    const next: Record<string, string> = {};
    /* a picture chosen but not uploaded yet counts: it is uploaded on save */
    if (!slide.image) next.image = "Add the picture for computers.";
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      notify.warning("Check the highlighted fields", { id: "admin-form-check" });
      return;
    }
    await save(slide);
  };

  /* no Undo: the server deletes the banner's pictures from storage with it */
  const remove = () => {
    const gone = saved;
    writes.remove.mutate(gone.id, {
      onSuccess: () => {
        notify.success("Banner deleted", { description: slideName(gone) });
        router.push(BACK.href);
      },
      onError: (err) => notify.error(err, { title: "Couldn’t delete the banner", retry: remove }),
    });
  };

  const position = all.findIndex((s) => s.id === slide.id) + 1;

  return (
    <ItemPage
      back={BACK}
      noun="banner"
      title={isNew ? "Add a banner" : slideName(saved)}
      description={isNew ? "New banners play last; move them on the Home page list." : `${slideKindLabel(saved)}, number ${position} in the order.`}
      actions={
        <Link href="/" target="_blank" className={textLink}>
          View the home page
        </Link>
      }
      dirty={dirty}
      busy={pictures.isUploading ? `Uploading picture… ${Math.round(pictures.progress)}%` : null}
      message={message}
      onSubmit={onSubmit}
      onDiscard={() => {
        if (isNew) return router.push(BACK.href);
        setSlide(saved);
        setErrors({});
        setMessage(null);
      }}
      onDelete={isNew ? undefined : remove}
    >
      <div className={`${adminPanel} mb-6 flex items-center gap-3 px-5 py-4 text-[15px] font-semibold`}>
        <Switch checked={!slide.hidden} onChange={(on) => set({ hidden: !on })} label="Show this banner on the home page" />
        Show this banner on the home page
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Picture for computers" className={`${adminPanel} p-5 lg:col-span-2`}>
          <div id={`${id}-image`} tabIndex={-1}>
            <ImagePicker
              kind="slide_image"
              defaultFit="contain"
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
            kind="slide_image"
            defaultFit="contain"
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
            <input
              id={`${id}-href`}
              value={slide.href ?? ""}
              onChange={(e) => set({ href: e.target.value })}
              placeholder="/shop/stickers"
              className={adminInput}
            />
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
            <p className="mt-1.5 text-[14px] text-graphite">Not shown on the slide. Read out to blind visitors and used as the slide&apos;s name here when it has no heading.</p>
          </div>
        </section>
        <section aria-label="Text on the banner" className={`${adminPanel} grid content-start gap-4 p-5 lg:col-span-2`}>
          <div>
            <h2 className="text-[17px] font-bold text-ink">
              Text on the banner <span className="font-normal text-graphite">(optional)</span>
            </h2>
            <p className="mt-1 text-[14px] text-graphite">Leave the heading empty for a picture-only banner. Give the button its own link, or it uses the banner&apos;s link. Short text looks best: the more words, the smaller they get so the card fits the banner.</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="grid content-start gap-4">
              <TextField id={`${id}-kicker`} label="Small line above the heading" value={slide.kicker} placeholder="Introducing EMFARSIS Pro" error={errors.kicker} onChange={(kicker) => set({ kicker })} />
              <TextField id={`${id}-title`} label="Heading" value={slide.title} placeholder="Print that works as hard as you do" error={errors.title} onChange={(title) => set({ title })} />
              <AlignField id={`${id}-align`} value={slide.style?.align} onChange={(align) => setStyle({ align })} />
              <TextField id={`${id}-body`} label="Text" value={slide.body} multiline placeholder="Business cards, flyers and banners, delivered across Ghana." error={errors.body} onChange={(body) => set({ body })} />
              <TextField id={`${id}-cta`} label="Button label" value={slide.cta} placeholder="Get started" error={errors.cta} onChange={(cta) => set({ cta })} />
              <div>
                <label htmlFor={`${id}-cta-href`} className={adminLabel}>
                  Button link <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input
                  id={`${id}-cta-href`}
                  value={slide.ctaHref ?? ""}
                  onChange={(e) => set({ ctaHref: e.target.value })}
                  placeholder="/shop/large-format/custom-posters"
                  aria-invalid={errors.ctaHref ? true : undefined}
                  className={adminInput}
                />
                {errors.ctaHref ? (
                  <p className={adminError}>{errors.ctaHref}</p>
                ) : (
                  <p className="mt-1.5 text-[14px] text-graphite">Where the button goes. Leave empty to use the banner&apos;s link.</p>
                )}
              </div>
            </div>
            <div className="grid content-start gap-4 lg:sticky lg:top-4">
              <BannerPreview slide={slide} />
            </div>
          </div>
          <div className="border-t border-line pt-4">
            <h3 className="text-[16px] font-bold text-ink">Colours</h3>
            <p className="mt-1 text-[14px] text-graphite">Match the card to the picture. Pick a swatch, any colour, or type a code such as #0b1f3a. Default keeps the usual navy look.</p>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {COLOURS.map((c) => (
                <ColorField
                  key={c.key}
                  id={`${id}-style.${c.key}`}
                  label={c.label}
                  value={slide.style?.[c.key]}
                  defaultColor={SLIDE_DEFAULTS[c.key]}
                  error={errors[`style.${c.key}`]}
                  onChange={(v) => setStyle({ [c.key]: v })}
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </ItemPage>
  );
}

/* The admin page of one hero banner; leave out slideId to add a new one */
export default function SlideEditor({ slideId, added }: SlideEditorProps) {
  const queryClient = useQueryClient();
  /* every slide, for the slide's place in the order and the "keep one showing" check */
  const list = useQuery(heroSlidesCollection.list());
  const detail = useQuery({ ...heroSlidesCollection.detail(slideId ?? "", queryClient), enabled: !!slideId });
  const all = list.data;

  if (list.error && !all) return <QueryErrorNote error={list.error} />;
  if (!all) return <ItemEditorSkeleton label="Loading banner" />;
  if (!slideId) return <SlideForm initial={blankPicture()} isNew all={all} />;

  const slide = detail.data;
  if (!slide && detail.error && !isNotFound(detail.error)) return <QueryErrorNote error={detail.error} />;
  if (!slide && detail.isPending) return <ItemEditorSkeleton label="Loading banner" />;
  if (!slide) return <ItemNotFound back={BACK} title="This banner wasn't found" />;
  return (
    <>
      <AddedNote show={added} noun="banner" />
      <SlideForm key={slide.id} initial={slide} isNew={false} all={all} />
    </>
  );
}
