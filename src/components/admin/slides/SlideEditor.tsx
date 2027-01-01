"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { heroSlidesCollection } from "@/queries/admin";
import { adminHeroSlidesService } from "@/services";
import type { Editable, SlideColorOption, SlideEditorProps, SlideFormProps, SlidePatch, SlideTextFieldProps } from "@/types/admin";
import { isNotFound, saveFailure } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { isPendingPicture } from "@/utils/pictures";
import type { HeroSlideAlign, HeroSlideColorKey, HeroSlidePart, HeroSlideStyle } from "@/types/home";
import { blankPicture, partAlignValue, SLIDE_DEFAULTS, slideKindLabel, slideName, toSlideInput } from "@/utils/slides";
import { notify } from "@/utils/toast";
import { focus, textLink } from "@/utils/ui";
import ItemNotFound from "@/components/empty-state/admin/ItemNotFound";
import { AddedNote, ItemPage, QueryErrorNote } from "../collection/ItemPage";
import ImagePicker from "../ImagePicker";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";
import Switch from "../Switch";
import AlignField from "./AlignField";
import BannerPreview, { BannerPreviewSheet } from "./BannerPreview";
import ColorChip from "./ColorChip";

const BACK = { href: "/admin/home-page", label: "All banners" };

/* the banner's colour chips; each sits next to the part it colours */
const COLOUR: Record<HeroSlideColorKey, SlideColorOption> = {
  cardColor: { key: "cardColor", label: "Card colour" },
  kickerColor: { key: "kickerColor", label: "Small line colour" },
  titleColor: { key: "titleColor", label: "Heading colour" },
  bodyColor: { key: "bodyColor", label: "Text colour" },
  buttonColor: { key: "buttonColor", label: "Button colour" },
  buttonTextColor: { key: "buttonTextColor", label: "Button text colour" },
  fillColor: { key: "fillColor", label: "Colour beside the picture" },
};

/* the shape of each picture's frame, and the longest side (pixels) its saved file may have.
   Wide: the hero on a 1440px computer screen. Phone: a square. */
const WIDE = { width: 1440, height: 416, keepShape: 2560 };
const PHONE = { width: 1080, height: 1080, keepShape: 1440 };

/* changes to one colour closer together than this (dragging in the picker) are one undo step */
const SAME_STEP_MS = 800;

/* a banner as text, to tell whether it changed; the order its style settings were made in doesn't count */
const snapshot = (s: Editable) => JSON.stringify({ ...s, style: Object.entries(s.style ?? {}).sort() });

/* text boxes keep the browser's own undo; the colour picker, switches and file buttons aren't text */
const isTextBox = (el: EventTarget | null) =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !["color", "radio", "checkbox", "file"].includes(el.type));

/* One optional line of the banner's text card; an empty box saves as no text */
function TextField({ id, label, value, placeholder, multiline, error, onChange, aside, children }: SlideTextFieldProps) {
  const common = {
    id,
    value: value ?? "",
    placeholder,
    "aria-invalid": !!error || undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <label htmlFor={id} className="block text-[15px] font-semibold">
          {label}
        </label>
        {aside}
      </div>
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
      {children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
    </div>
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
  const dirty = isNew || snapshot(slide) !== snapshot(saved);

  const set = (patch: SlidePatch) => {
    setSlide((s) => ({ ...s, ...patch }));
    setMessage(null);
  };

  /* colours, alignment and how the pictures sit; a style with nothing set is no style */
  const setStyle = (patch: HeroSlideStyle) =>
    setSlide((s) => {
      const next = Object.fromEntries(Object.entries({ ...s.style, ...patch }).filter(([, v]) => v !== undefined)) as HeroSlideStyle;
      return { ...s, style: Object.keys(next).length ? next : undefined };
    });

  /* each part's own alignment; the older single one is dropped once a part is set, keeping the look */
  const setPartAlign = (part: HeroSlidePart, value: HeroSlideAlign) =>
    setStyle({
      kickerAlign: partAlignValue(slide.style, "kicker"),
      titleAlign: partAlignValue(slide.style, "title"),
      bodyAlign: partAlignValue(slide.style, "body"),
      [`${part}Align`]: value,
      align: undefined,
    });

  /* Undo for colours: what each colour was before a change (undefined = not set). Only colours are
     kept, never whole banners, which can hold large pictures. */
  const [colourSteps, setColourSteps] = useState<{ key: HeroSlideColorKey; before?: string }[]>([]);
  const lastChange = useRef<{ key: HeroSlideColorKey; at: number } | null>(null);
  const setColour = (key: HeroSlideColorKey, value: string | undefined) => {
    const before = slide.style?.[key];
    if (before === value) return;
    const at = Date.now();
    const sameStep = lastChange.current?.key === key && at - lastChange.current.at < SAME_STEP_MS;
    lastChange.current = { key, at };
    if (!sameStep) setColourSteps((steps) => [...steps, { key, before }]);
    setStyle({ [key]: value });
  };
  const lastStep = colourSteps.at(-1);
  const undoColour = () => {
    if (!lastStep) return;
    lastChange.current = null;
    setStyle({ [lastStep.key]: lastStep.before });
    setColourSteps((steps) => steps.slice(0, -1));
  };
  const clearColourSteps = () => {
    lastChange.current = null;
    setColourSteps([]);
  };

  /* Cmd+Z or Ctrl+Z anywhere on the page except in a text box */
  const onUndoKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== "z" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
    if (!lastStep || isTextBox(e.target)) return;
    e.preventDefault();
    undoColour();
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onUndoKey(e);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const undoButton = (
    <button
      type="button"
      onClick={undoColour}
      disabled={!lastStep}
      title={lastStep ? `Undo: ${COLOUR[lastStep.key].label.toLowerCase()}` : "No colour changes to undo"}
      className={`h-9 cursor-pointer rounded-md border border-line bg-white px-3 text-[14px] font-semibold transition-colors hover:border-ink disabled:cursor-default disabled:text-graphite disabled:opacity-60 disabled:hover:border-line ${focus}`}
    >
      Undo colour
    </button>
  );

  /* one colour palette open at a time */
  const [openColour, setOpenColour] = useState<HeroSlideColorKey | null>(null);
  /* the colour being picked from the computer picture, which scrolls into view and takes the focus */
  const [picking, setPicking] = useState<HeroSlideColorKey | null>(null);
  const toggleColour = useCallback((key: HeroSlideColorKey, open: boolean) => {
    setOpenColour((cur) => (open ? key : cur === key ? null : cur));
    if (open) setPicking(null);
  }, []);
  const chipId = (key: HeroSlideColorKey) => `${id}-style.${key}`;
  const endPicking = (key: HeroSlideColorKey) => {
    setPicking(null);
    document.getElementById(chipId(key))?.focus();
  };
  const chip = (key: HeroSlideColorKey, placement?: "start" | "end") => (
    <ColorChip
      key={key}
      id={chipId(key)}
      label={COLOUR[key].label}
      value={slide.style?.[key]}
      defaultColor={SLIDE_DEFAULTS[key]}
      error={errors[`style.${key}`]}
      open={openColour === key}
      onOpenChange={(open) => toggleColour(key, open)}
      onChange={(v) => setColour(key, v)}
      placement={placement}
      onPickFromPicture={slide.image ? () => setPicking(key) : undefined}
    />
  );
  const align = (part: HeroSlidePart, name: string) => (
    <AlignField part={name} value={partAlignValue(slide.style, part)} onChange={(v) => setPartAlign(part, v)} />
  );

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
        clearColourSteps();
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

  /* only a picture shown whole leaves space beside it */
  const showsFill =
    (!!slide.image && slide.style?.imageFit === "contain") || (!!slide.mobileImage && slide.style?.mobileImageFit === "contain");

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
        setPicking(null);
        clearColourSteps();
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
              label="Picture for computers: 1920 × 500 pixels"
              hint="Keep words and the subject in the middle: the edges trim a little on some screens. Other sizes work too, and a small picture is never enlarged when it is saved."
              value={slide.image || undefined}
              onChange={(image) => {
                setPicking(null); // the picture being picked from is gone
                set({ image: image ?? "" });
              }}
              fit={slide.style?.imageFit}
              onFitChange={(imageFit) => setStyle({ imageFit })}
              position={slide.style?.imagePosition}
              onPositionChange={(imagePosition) => setStyle({ imagePosition })}
              fillColor={slide.style?.fillColor}
              onPick={
                picking
                  ? (hex) => {
                      lastChange.current = null; // always its own undo step
                      setColour(picking, hex);
                      endPicking(picking);
                    }
                  : undefined
              }
              onPickCancel={picking ? () => endPicking(picking) : undefined}
              {...WIDE}
            />
          </div>
          {errors.image && <p className={adminError}>{errors.image}</p>}
          {showsFill && (
            <div className="mt-4">
              <p className="mb-1.5 text-[14px] text-graphite">Fills any space left around a picture when the whole photo is shown, on computers and phones.</p>
              <div className="flex flex-wrap items-center gap-2">
                {chip("fillColor")}
                {undoButton}
              </div>
            </div>
          )}
        </section>
        <section aria-label="Picture for phones" className={`${adminPanel} p-5`}>
          <ImagePicker
            kind="slide_image"
            defaultFit="contain"
            label="Picture for phones (optional): 1080 × 1080 pixels"
            hint="Keep words and the subject in the middle: the edges trim a little on some screens. Other sizes work too. Without it, phones show the picture for computers."
            value={slide.mobileImage}
            onChange={(mobileImage) => set({ mobileImage })}
            fit={slide.style?.mobileImageFit}
            onFitChange={(mobileImageFit) => setStyle({ mobileImageFit })}
            position={slide.style?.mobileImagePosition}
            onPositionChange={(mobileImagePosition) => setStyle({ mobileImagePosition })}
            fillColor={slide.style?.fillColor}
            {...PHONE}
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
          {/* computers: fields on the left, the preview stays in view on the right while scrolling */}
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
            <div className="grid content-start gap-4">
              <div>
                <p className="mb-1.5 text-[14px] text-graphite">Match the colours to the picture: pick a swatch, any colour, type a code such as #0b1f3a, or pick one from the picture.</p>
                <div className="flex flex-wrap items-center gap-2">
                  {chip("cardColor")}
                  {undoButton}
                </div>
                <div className="mt-3 flex items-center gap-3 text-[15px] font-semibold">
                  <Switch checked={!slide.style?.noCard} onChange={(on) => setStyle({ noCard: on ? undefined : true })} label="Colour shape behind the text" />
                  Colour shape behind the text
                </div>
                <p className="mt-1.5 text-[14px] text-graphite">
                  Switch it off to put the words straight on the picture on computers. Phones keep the card colour, so choose text colours that are easy to read on both.
                </p>
              </div>
              <TextField
                id={`${id}-kicker`}
                label="Small line above the heading"
                value={slide.kicker}
                placeholder="Introducing EMFARSIS Pro"
                error={errors.kicker}
                onChange={(kicker) => set({ kicker })}
                aside={align("kicker", "small line")}
              >
                {chip("kickerColor")}
              </TextField>
              <TextField
                id={`${id}-title`}
                label="Heading"
                value={slide.title}
                placeholder="Print that works as hard as you do"
                error={errors.title}
                onChange={(title) => set({ title })}
                aside={align("title", "heading")}
              >
                {chip("titleColor")}
              </TextField>
              <TextField
                id={`${id}-body`}
                label="Text"
                value={slide.body}
                multiline
                placeholder="Business cards, flyers and banners, delivered across Ghana."
                error={errors.body}
                onChange={(body) => set({ body })}
                aside={align("body", "text")}
              >
                {chip("bodyColor")}
              </TextField>
              <TextField id={`${id}-cta`} label="Button label" value={slide.cta} placeholder="Get started" error={errors.cta} onChange={(cta) => set({ cta })}>
                {chip("buttonColor")}
                {chip("buttonTextColor", "end")}
              </TextField>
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
                  <p className="mt-1.5 text-[14px] text-graphite">Where the button goes. Leave empty to use the banner&apos;s link. The button lines up with the text.</p>
                )}
              </div>
            </div>
            {/* self-start lets the column stick instead of stretching to the fields' height */}
            <div className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
              <BannerPreview slide={slide} />
            </div>
          </div>
          <BannerPreviewSheet slide={slide} />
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
