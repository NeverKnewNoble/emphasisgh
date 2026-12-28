"use client";

import { useId, useRef, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { isApiError } from "@/services";
import type { CategoryFormProps, SectionDraft } from "@/types/admin";
import { newSection } from "@/utils/adminCategories";
import { pluralise, slugify } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton } from "@/utils/ui";
import ImagePicker from "./ImagePicker";

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";

/* Name, introduction and sections in one place, for both "Add a category" and "Edit" */
export default function CategoryForm({ category, others, onSave, onCancel }: CategoryFormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const isNew = !category;
  const [name, setName] = useState(category?.name ?? "");
  const [intro, setIntro] = useState(category?.intro ?? "");
  const [image, setImage] = useState(category?.image);
  const [sections, setSections] = useState<SectionDraft[]>(() =>
    category?.groups.length ? category.groups.map((g) => ({ ...g, key: g.slug })) : [newSection()],
  );
  // the row to focus after "Add a section" or Enter
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; sections?: string }>({});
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
  const remove = (key: string) => setSections((list) => list.filter((s) => s.key !== key));

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    const slug = category?.slug ?? slugify(trimmed);
    const kept = sections.map((s) => ({ ...s, name: s.name.trim() })).filter((s) => s.name || s.productCount > 0);
    const names = kept.map((s) => s.name.toLowerCase());
    const next: typeof errors = {};
    if (!trimmed) next.name = "Give the category a name.";
    else if (others.some((o) => o.slug === slug || o.name.toLowerCase() === trimmed.toLowerCase()))
      next.name = "There's already a category with this name.";
    if (kept.some((s) => !s.name)) next.sections = "A section with products needs a name.";
    else if (names.some((n, i) => names.indexOf(n) !== i)) next.sections = "Two sections have the same name.";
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
      await save(slug, trimmed, kept, picture);
    } catch (err) {
      /* the server's field errors: name/slug clash → the name, groups.* → the sections */
      const f = isApiError(err) ? err.fields : {};
      const sectionError = Object.entries(f).find(([k]) => k.startsWith("groups"))?.[1];
      setErrors({ name: f.name ?? f.slug, sections: sectionError });
      if (f.name || f.slug || sectionError)
        notify.warning("Check the highlighted fields", { id: `${id}-save`, description: f.name ?? f.slug ?? sectionError });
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

  const save = (slug: string, trimmed: string, kept: SectionDraft[], picture: string | undefined) =>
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
        groups: kept.map((s) => ({ slug: s.slug || slugify(s.name), name: s.name, productCount: s.productCount })),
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
        hint="Shown on the category tile and page header. Any size works:"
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

      <fieldset className="min-w-0" aria-describedby={`${id}-sections-hint`}>
        <legend className="text-[15px] font-semibold">Sections</legend>
        <p id={`${id}-sections-hint`} className="mt-0.5 text-[14px] text-graphite">
          Groups of products on the category page, like Boxes and Bags. Leave a row empty to skip it.
        </p>

        <ol className="mt-3 flex max-w-xl flex-col gap-2">
          {sections.map((s, i) => (
            <li key={s.key} className="flex items-center gap-2">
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
              {/* same width either way, so every input lines up */}
              <div className="flex w-24 shrink-0 justify-end">
                {s.productCount > 0 ? (
                  <span className="text-[14px] text-graphite" title="Move its products to another section before removing it">
                    {pluralise(s.productCount, "product")}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => remove(s.key)}
                    disabled={sections.length === 1}
                    className={`grid size-11 place-items-center rounded-md text-graphite hover:bg-paper hover:text-ink disabled:invisible ${focus}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                    <span className="sr-only">Remove section {s.name || i + 1}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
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
