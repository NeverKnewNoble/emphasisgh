"use client";

import { useId, useRef, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { isApiError } from "@/services";
import type { CategoryFormProps, SectionDraft } from "@/types/admin";
import { canTakeProducts, newSection, toGroups } from "@/utils/adminCategories";
import { pluralise, slugify } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { HEADER_PHOTOS } from "@/utils/sampleData";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton } from "@/utils/ui";
import ImagePicker from "./ImagePicker";
import ColorChip from "./slides/ColorChip";

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";

const smallButton = `rounded-md px-3 py-1.5 text-[15px] font-semibold disabled:opacity-50 ${focus}`;

/* ink, the page banner's own colour */
const BANNER_COLOR = "#111111";

/* Name, introduction, pictures and sections in one place, for both "Add a category" and "Edit" */
export default function CategoryForm({ category, others, onSave, onCancel }: CategoryFormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const isNew = !category;
  const standardPhoto = !!category && !!HEADER_PHOTOS.categories[category.slug];
  const [name, setName] = useState(category?.name ?? "");
  const [intro, setIntro] = useState(category?.intro ?? "");
  const [image, setImage] = useState(category?.image);
  const [bannerImage, setBannerImage] = useState(category?.bannerImage);
  const [bannerColor, setBannerColor] = useState(category?.bannerColor);
  const [colorOpen, setColorOpen] = useState(false);
  const [sections, setSections] = useState<SectionDraft[]>(() =>
    category?.groups.length ? category.groups.map((g) => ({ ...g, key: g.slug })) : [newSection()],
  );
  // the row to focus after "Add a section" or Enter
  const [focusKey, setFocusKey] = useState<string | null>(null);
  // the section asking where its products go before it is removed, and the row picked so far
  const [asking, setAsking] = useState<{ key: string; target: string } | null>(null);
  const [errors, setErrors] = useState<{ name?: string; sections?: string; bannerColor?: string }>({});
  const [saving, setSaving] = useState(false);
  // a newly chosen picture stays in the page until Save, then goes to Blob
  const pictures = usePendingPictures("category_image");

  const addSection = (after?: number) => {
    const row = newSection();
    setSections((list) => {
      const next = [...list];
      next.splice(after === undefined ? next.length : after + 1, 0, row);
      return next;
    });
    setFocusKey(row.key);
  };
  const rename = (key: string, value: string) => setSections((list) => list.map((s) => (s.key === key ? { ...s, name: value } : s)));
  const sectionName = (s: SectionDraft) => s.name.trim() || `Section ${sections.indexOf(s) + 1}`;
  const targetsFor = (key: string) => sections.filter((s) => s.key !== key && canTakeProducts(s));
  /* its own products, plus those of removed sections that were going to move here */
  const productsToMove = (s: SectionDraft) =>
    sections.reduce((n, r) => (r.key === s.key || r.moveTo === s.key ? n + r.productCount : n), 0);

  // the question goes away if its products or the possible targets do
  const askingRow = sections.find((s) => s.key === asking?.key && productsToMove(s) > 0 && targetsFor(s.key).length > 0);

  /* A section with products stays in the list, marked with where they go. One without is dropped.
     Sections already sending their products here send them to the same target instead. */
  const remove = (key: string, target?: string) => {
    setSections((list) =>
      list
        .map((s) => (target && (s.moveTo === key || (s.key === key && s.productCount > 0)) ? { ...s, moveTo: target } : s))
        .filter((s) => s.key !== key || s.moveTo),
    );
    setAsking(null);
    setErrors((e) => ({ ...e, sections: undefined }));
  };
  const keep = (key: string) => {
    setAsking(null);
    document.getElementById(`${id}-remove-${key}`)?.focus();
  };
  const undoRemove = (key: string) => {
    setSections((list) => list.map((s) => (s.key === key ? { ...s, moveTo: undefined } : s)));
    setFocusKey(key);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    const slug = category?.slug ?? slugify(trimmed);
    const kept = sections.filter((s) => !s.moveTo).map((s) => ({ ...s, name: s.name.trim() })).filter((s) => s.name || s.productCount > 0);
    // a section being removed whose target has since lost its name
    const stranded = sections.find((s) => s.moveTo && !targetsFor(s.key).some((t) => t.key === s.moveTo));
    const names = kept.map((s) => s.name.toLowerCase());
    const next: typeof errors = {};
    if (!trimmed) next.name = "Give the category a name.";
    else if (others.some((o) => o.slug === slug || o.name.toLowerCase() === trimmed.toLowerCase()))
      next.name = "There's already a category with this name.";
    if (kept.some((s) => !s.name)) next.sections = "A section with products needs a name.";
    else if (names.some((n, i) => names.indexOf(n) !== i)) next.sections = "Two sections have the same name.";
    else if (kept.some((s) => !s.slug && !slugify(s.name))) next.sections = "Use letters or numbers in each section's name.";
    else if (stranded) next.sections = `Choose where the products in ${sectionName(stranded)} go: undo its removal, or name the section they move to.`;
    else if (askingRow) next.sections = `Finish removing ${sectionName(askingRow)}, or choose Keep section.`;
    setErrors(next);
    if (next.name || next.sections) {
      notify.warning("Check the highlighted fields", { id: `${id}-save`, description: next.name ?? next.sections });
      return;
    }

    /* the success toast comes from the page (it knows what was saved); problems are shown here */
    setSaving(true);
    try {
      let picture = image;
      if (isPendingPicture(picture)) {
        notify.loading("Uploading picture…", { id: `${id}-save` });
        picture = await pictures.upload(picture, slugify(trimmed) || "category");
        setImage(picture); // so "Try again" doesn't upload it twice
      }
      let banner = bannerImage;
      if (isPendingPicture(banner)) {
        notify.loading("Uploading banner picture…", { id: `${id}-save` });
        banner = await pictures.upload(banner, `${slugify(trimmed) || "category"}-banner`);
        setBannerImage(banner);
      }
      await save(slug, trimmed, picture, banner);
    } catch (err) {
      /* the server's field errors: name/slug clash → the name, groups.* → the sections */
      const f = isApiError(err) ? err.fields : {};
      const sectionError = Object.entries(f).find(([k]) => k.startsWith("groups"))?.[1];
      setErrors({ name: f.name ?? f.slug, sections: sectionError, bannerColor: f.bannerColor });
      if (f.name || f.slug || sectionError || f.bannerColor)
        notify.warning("Check the highlighted fields", { id: `${id}-save`, description: f.name ?? f.slug ?? sectionError ?? f.bannerColor });
      else
        notify.error(err, {
          id: `${id}-save`,
          title: isNew ? "Category not added" : "Changes not saved",
          retry: () => form.current?.requestSubmit(),
        });
    } finally {
      setSaving(false);
    }
  };

  const save = (slug: string, trimmed: string, picture: string | undefined, banner: string | undefined) =>
    onSave(
      {
        slug,
        name: trimmed,
        intro: intro.trim(),
        art: category?.art ?? "promo-items",
        color: category?.color,
        tone: category?.tone ?? "bg-paper",
        visible: category?.visible ?? false,
        image: picture,
        bannerImage: banner,
        bannerColor,
        groups: toGroups(sections),
      },
      `${id}-save`,
    );

  return (
    <form ref={form} noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <label htmlFor={`${id}-name`} className="mb-1.5 block text-[15px] font-semibold">
            Name
          </label>
          <input
            id={`${id}-name`}
            autoFocus={isNew}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Packaging"
            aria-invalid={!!errors.name || undefined}
            aria-describedby={errors.name ? `${id}-name-error` : `${id}-name-hint`}
            className={input}
          />
          {errors.name ? (
            <p id={`${id}-name-error`} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
              {errors.name}
            </p>
          ) : (
            <p id={`${id}-name-hint`} className="mt-1.5 truncate text-[14px] text-graphite">
              /shop/{category?.slug ?? (slugify(name) || "…")}
            </p>
          )}
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-intro`} className="mb-1.5 block text-[15px] font-semibold">
            Introduction <span className="font-normal text-graphite">(optional)</span>
          </label>
          <textarea
            id={`${id}-intro`}
            rows={2}
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            placeholder="Boxes, bags and labels with your brand on them."
            className="w-full rounded-md border border-line px-3 py-2.5 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30"
          />
        </div>
      </div>

      <ImagePicker
        label="Category picture"
        hint="Shown in the shop's menus. Any size works:"
        value={image}
        onChange={setImage}
        width={800}
        height={800}
        kind="category_image"
        placeholder={
          <div className={`h-full w-full p-3 ${category?.tone ?? "bg-paper"}`}>
            <ProductArt kind={category?.art ?? "promo-items"} color={category?.color} />
          </div>
        }
      />

      <div>
        <ImagePicker
          kind="category_image"
          label="Banner picture (optional)"
          hint={`Shown across the top of the category page. Best at 1920 × 400. The heading sits on the left, so keep the subject and any words on the right, away from the top and bottom edges. ${standardPhoto ? "Without one, the standard photo shows. " : ""}Any size works:`}
          value={bannerImage}
          onChange={(value) => setBannerImage(value || undefined)}
          width={1920}
          height={400}
          placeholder={
            <div className="grid h-full w-full place-items-center bg-paper p-3 text-center text-[14px] text-graphite">
              {standardPhoto ? "Uses the standard photo" : "No picture"}
            </div>
          }
        />
        <p className="mt-4 mb-1.5 text-[14px] text-graphite">Behind the heading, over the left of the picture, or the whole banner without one. The words turn black or white to stay readable.</p>
        <div className="flex">
          <ColorChip
            id={`${id}-bannerColor`}
            label="Background colour"
            value={bannerColor}
            defaultColor={BANNER_COLOR}
            error={errors.bannerColor}
            open={colorOpen}
            onOpenChange={setColorOpen}
            onChange={setBannerColor}
          />
        </div>
      </div>

      <fieldset className="min-w-0" aria-describedby={`${id}-sections-hint`}>
        <legend className="text-[15px] font-semibold">Sections</legend>
        <p id={`${id}-sections-hint`} className="mt-0.5 text-[14px] text-graphite">
          Groups of products on the category page, like Boxes and Bags. Leave a row empty to skip it.
        </p>

        <ol className="mt-3 flex max-w-xl flex-col gap-2">
          {sections.map((s, i) => {
            const title = sectionName(s);
            if (s.moveTo) {
              const target = targetsFor(s.key).find((t) => t.key === s.moveTo);
              const products = `Its ${pluralise(s.productCount, "product")}`;
              return (
                <li key={s.key} className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper px-3 py-2">
                  <p className="min-w-0 text-[14px] break-words">
                    <span className="text-[16px] text-graphite line-through">{title}</span>
                    <br />
                    {target ? (
                      `Removed when you save. ${products} ${s.productCount === 1 ? "moves" : "move"} to ${target.name.trim()}.`
                    ) : (
                      <span className="font-semibold text-[#c8102e]">
                        {products} {s.productCount === 1 ? "has" : "have"} nowhere to go: the section you chose has no name. Name it, or undo this.
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    autoFocus
                    onClick={() => undoRemove(s.key)}
                    className={`shrink-0 rounded-sm text-[15px] font-semibold text-cyan-ink hover:underline hover:underline-offset-4 ${focus}`}
                  >
                    Undo<span className="sr-only"> removing {title}</span>
                  </button>
                </li>
              );
            }

            const moving = productsToMove(s);
            const targets = targetsFor(s.key);
            const stuck = moving > 0 && targets.length === 0;
            const isAsking = askingRow?.key === s.key;
            const picked = targets.find((t) => t.key === asking?.target);
            return (
              <li key={s.key}>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap">
                  <label htmlFor={`${id}-s-${s.key}`} className="sr-only">
                    Section {i + 1}
                  </label>
                  <input
                    id={`${id}-s-${s.key}`}
                    value={s.name}
                    autoFocus={s.key === focusKey}
                    onChange={(e) => rename(s.key, e.target.value)}
                    onKeyDown={(e) => {
                      // Enter starts the next section instead of saving the whole form
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        if (s.name.trim()) addSection(i);
                      }
                    }}
                    placeholder={i === 0 ? "Boxes" : "Another section"}
                    className={`${input} min-w-0 flex-1`}
                  />
                  {/* same width with or without products, so every input lines up; under the input on phones */}
                  <span className={`order-last basis-full text-[14px] text-graphite sm:order-none sm:block sm:shrink-0 sm:basis-24 sm:text-right ${s.productCount > 0 ? "" : "hidden"}`}>
                    {s.productCount > 0 && pluralise(s.productCount, "product")}
                  </span>
                  <button
                    id={`${id}-remove-${s.key}`}
                    type="button"
                    onClick={() => (moving > 0 ? setAsking({ key: s.key, target: "" }) : remove(s.key))}
                    disabled={stuck}
                    aria-expanded={moving > 0 ? isAsking : undefined}
                    aria-describedby={stuck ? `${id}-stuck-${s.key}` : undefined}
                    className={`grid size-11 shrink-0 place-items-center rounded-md text-graphite hover:bg-paper hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-graphite ${focus}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                    <span className="sr-only">Remove section {s.name || i + 1}</span>
                  </button>
                </div>
                {stuck && (
                  <p id={`${id}-stuck-${s.key}`} className="mt-1 text-[14px] text-graphite">
                    To remove this section, first add another one for {moving === 1 ? "its product" : "its products"} to move to.
                  </p>
                )}
                {isAsking && (
                  <div
                    role="group"
                    aria-label={`Remove ${title}`}
                    className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-[#c8102e]/30 bg-[#c8102e]/5 p-3 text-[15px]"
                  >
                    <label htmlFor={`${id}-move-${s.key}`} className="font-semibold">
                      Move {pluralise(moving, "product")} to
                    </label>
                    <select
                      id={`${id}-move-${s.key}`}
                      autoFocus
                      value={picked?.key ?? ""}
                      onChange={(e) => setAsking({ key: s.key, target: e.target.value })}
                      className="h-9 max-w-full min-w-0 rounded-md border border-line bg-white px-2 text-[15px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                    >
                      <option value="">Choose…</option>
                      {targets.map((t) => (
                        <option key={t.key} value={t.key}>
                          {t.name.trim()}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!picked}
                        onClick={() => remove(s.key, picked?.key)}
                        className={`${smallButton} bg-[#c8102e] text-white`}
                      >
                        Remove section
                      </button>
                      <button type="button" onClick={() => keep(s.key)} className={`${smallButton} border border-ink/20 bg-white hover:border-ink`}>
                        Keep section
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {errors.sections && <p className="mt-2 text-[14px] font-semibold text-[#c8102e]">{errors.sections}</p>}
        <button
          type="button"
          onClick={() => addSection()}
          className={`mt-3 inline-flex items-center gap-1.5 rounded-sm text-[15px] font-semibold text-cyan-ink hover:underline hover:underline-offset-4 ${focus}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add a section
        </button>
      </fieldset>

      <div className="flex flex-wrap gap-3 border-t border-line pt-5">
        <button type="submit" disabled={saving} className={`${primaryButton} disabled:opacity-50`}>
          {pictures.isUploading ? "Uploading…" : saving ? "Saving…" : isNew ? "Add category" : "Save changes"}
        </button>
        <button type="button" onClick={onCancel} className={ghostButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}
