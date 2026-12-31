"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useProductTypeMutations } from "@/hooks/useAdminCatalog";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { isApiError } from "@/services";
import type { AdminProductType, CategoryMenuItemsProps, ProductTypeFormProps, ProductTypesPanelProps } from "@/types/admin";
import { pluralise, slugify } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import ImagePicker from "./ImagePicker";

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";
const moveButton = `grid size-8 place-items-center rounded-md ring-1 ring-line hover:ring-ink/30 disabled:opacity-30 ${focus}`;

/* what the shop does with it, in plain words */
const shopNote = (t: AdminProductType) =>
  t.publishedCount >= 2
    ? `Lists its ${t.publishedCount} live products`
    : t.publishedCount === 1
      ? "Opens its one live product"
      : "Not in the shop until a product in it is live";

/* Add or edit one menu item: name, web address, introduction, picture and section */
function ProductTypeForm({ category, groupSlug, type, onDone }: ProductTypeFormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const isNew = !type;
  const m = useProductTypeMutations();
  const pictures = usePendingPictures("category_image");
  const [name, setName] = useState(type?.name ?? "");
  const [slug, setSlug] = useState(type?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [intro, setIntro] = useState(type?.intro ?? "");
  const [picture, setPicture] = useState(type?.picture);
  const [group, setGroup] = useState(type?.groupSlug ?? groupSlug ?? "");
  const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
  const [saving, setSaving] = useState(false);
  const toastId = `${id}-save`;

  /* same rule as the server: no other menu item, and no product outside this one, at that address */
  const clash = (s: string) => {
    if ((category.types ?? []).some((t) => t.slug === s && t.id !== type?.id)) return "Another menu item in this category already uses that web address.";
    return undefined;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    const address = slug.trim() || slugify(trimmed);
    const next: typeof errors = {};
    if (!trimmed) next.name = "Give the menu item a name.";
    if (!address) next.slug = "Enter a web address using letters or numbers.";
    else next.slug = clash(address);
    setErrors(next);
    if (next.name || next.slug) {
      notify.warning("Check the highlighted fields", { id: toastId, description: next.name ?? next.slug });
      return;
    }

    setSaving(true);
    try {
      let pic = picture;
      if (isPendingPicture(pic)) {
        notify.loading("Uploading picture…", { id: toastId });
        pic = await pictures.upload(pic, address);
        setPicture(pic); // so "Try again" doesn't upload it twice
      }
      const fields = { name: trimmed, slug: address, intro: intro.trim(), groupSlug: group || null };
      if (type) {
        const saved = await m.update.mutateAsync({ id: type.id, patch: { ...fields, picture: pic ?? null } });
        notify.success("Changes saved", { id: toastId, description: saved.name });
      } else {
        const saved = await m.create.mutateAsync({ categorySlug: category.slug, ...fields, ...(pic && { picture: pic }) });
        notify.success("Menu item added", {
          id: toastId,
          description: `${saved.name}. Choose it under "Shown under" in a product's editor to put products in it.`,
        });
      }
      onDone();
    } catch (err) {
      const f = isApiError(err) ? err.fields : {};
      setErrors({ name: f.name, slug: f.slug });
      if (f.name || f.slug) notify.warning("Check the highlighted fields", { id: toastId, description: f.name ?? f.slug });
      else
        notify.error(err, {
          id: toastId,
          title: isNew ? "Menu item not added" : "Changes not saved",
          retry: () => form.current?.requestSubmit(),
        });
    } finally {
      setSaving(false);
    }
  };

  const fieldError = (key: keyof typeof errors) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
        {errors[key]}
      </p>
    ) : null;

  return (
    <form ref={form} noValidate onSubmit={onSubmit} className="flex flex-col gap-4 rounded-md bg-white p-4 ring-2 ring-cyan">
      <h4 className="text-[16px] font-bold">{isNew ? "New menu item" : `Edit ${type.name}`}</h4>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-name`} className="mb-1.5 block text-[15px] font-semibold">
            Name
          </label>
          <input
            id={`${id}-name`}
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            placeholder="Backdrop banners"
            aria-invalid={!!errors.name || undefined}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
            className={input}
          />
          {fieldError("name")}
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-slug`} className="mb-1.5 block text-[15px] font-semibold">
            Web address
          </label>
          <div className="flex">
            <span aria-hidden className="flex items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] whitespace-nowrap text-graphite">
              /shop/{category.slug}/
            </span>
            <input
              id={`${id}-slug`}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              aria-invalid={!!errors.slug || undefined}
              aria-describedby={errors.slug ? `${id}-slug-error` : undefined}
              className={`${input} min-w-0 rounded-l-none`}
            />
          </div>
          {fieldError("slug")}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={`${id}-intro`} className="mb-1.5 block text-[15px] font-semibold">
            Introduction <span className="font-normal text-graphite">(optional)</span>
          </label>
          <textarea
            id={`${id}-intro`}
            rows={2}
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            placeholder="Big printed backdrops for events, launches and photo walls."
            className="w-full rounded-md border border-line px-3 py-2.5 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30"
          />
          <p className="mt-1 text-[14px] text-graphite">Shown above its products when it lists two or more.</p>
        </div>
        <div className="min-w-0">
          <label htmlFor={`${id}-group`} className="mb-1.5 block text-[15px] font-semibold">
            Section
          </label>
          <select id={`${id}-group`} value={group} onChange={(e) => setGroup(e.target.value)} className={input}>
            {category.groups.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name}
              </option>
            ))}
            <option value="">No section (not in the menu)</option>
          </select>
          {!isNew && type.productCount > 0 && group !== (type.groupSlug ?? "") && (
            <p className="mt-1 text-[14px] text-graphite">Its {pluralise(type.productCount, "product")} move with it.</p>
          )}
        </div>
      </div>
      <ImagePicker
        label="Picture (optional)"
        hint="Shown on its tile in the menu and category page. Without one, its first product's photo is used. Any size works:"
        value={picture}
        onChange={setPicture}
        width={800}
        height={800}
        kind="category_image"
      />
      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <button type="submit" disabled={saving} className={`${primaryButton} disabled:opacity-50`}>
          {pictures.isUploading ? "Uploading…" : saving ? "Saving…" : isNew ? "Add menu item" : "Save changes"}
        </button>
        <button type="button" onClick={onDone} className={ghostButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/* One menu item: its counts and what the shop does with it, with move, edit, view and delete */
function ProductTypeRow({
  category,
  type: t,
  index,
  total,
  onMove,
}: {
  category: ProductTypesPanelProps["category"];
  type: AdminProductType;
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
}) {
  const m = useProductTypeMutations();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const remove = () =>
    m.remove.mutate(t, {
      onSuccess: () => notify.success("Menu item deleted", { description: t.name }),
      onError: (err) => {
        setConfirm(false);
        notify.error(err, { title: "Menu item not deleted", retry: remove });
      },
    });

  if (editing) return <ProductTypeForm category={category} type={t} onDone={() => setEditing(false)} />;

  return (
    <li className="rounded-md bg-white ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-3 px-3 py-2.5">
        <div className="flex gap-1">
          <button type="button" disabled={index === 0} onClick={() => onMove(index, index - 1)} className={moveButton}>
            <span className="sr-only">Move {t.name} up</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>
          <button type="button" disabled={index === total - 1} onClick={() => onMove(index, index + 1)} className={moveButton}>
            <span className="sr-only">Move {t.name} down</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
        {t.picture && (
          // eslint-disable-next-line @next/next/no-img-element -- uploaded picture
          <img src={t.picture} alt="" className="size-10 shrink-0 rounded-md object-cover" />
        )}
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-semibold">{t.name}</p>
          <p className="text-[14px] text-graphite">
            {pluralise(t.productCount, "product")}
            {t.productCount !== t.publishedCount && `, ${t.publishedCount} live`}. {shopNote(t)}.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[15px]">
          <button type="button" onClick={() => setEditing(true)} className={textLink}>
            Edit<span className="sr-only"> {t.name}</span>
          </button>
          {t.publishedCount > 0 && category.visible && (
            <Link href={`/shop/${category.slug}/${t.slug}`} target="_blank" className={`rounded-sm font-semibold text-graphite hover:text-ink ${focus}`}>
              View<span className="sr-only"> {t.name} in the shop</span>
            </Link>
          )}
          {!confirm && (
            <button type="button" onClick={() => setConfirm(true)} className={`rounded-sm font-semibold text-graphite hover:text-[#c8102e] ${focus}`}>
              Delete<span className="sr-only"> {t.name}</span>
            </button>
          )}
        </div>
      </div>
      {confirm && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c8102e]/30 bg-[#c8102e]/5 px-3 py-2.5 text-[15px]">
          {t.productCount > 0 ? (
            <p>
              <span className="font-semibold">{t.name} still has {pluralise(t.productCount, "product")}.</span> Move{" "}
              {t.productCount === 1 ? "it" : "them"} to another menu item first: open each product and change &ldquo;Shown under&rdquo;.
            </p>
          ) : (
            <p>
              <span className="font-semibold">Delete {t.name}?</span> It has no products.
            </p>
          )}
          <div className="flex gap-3">
            {t.productCount === 0 && (
              <button
                type="button"
                disabled={m.remove.isPending}
                onClick={remove}
                className={`rounded-full bg-[#c8102e] px-4 py-1.5 font-semibold text-white disabled:opacity-50 ${focus}`}
              >
                Delete
              </button>
            )}
            <button type="button" onClick={() => setConfirm(false)} autoFocus className={`${ghostButton} px-4 py-1.5 text-[15px]`}>
              {t.productCount === 0 ? "Keep it" : "OK"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

/* The menu items under one section, in menu order, with "Add a menu item" */
function ProductTypesPanel({ category, groupSlug, groupName, types }: ProductTypesPanelProps) {
  const m = useProductTypeMutations();
  const [adding, setAdding] = useState(false);

  const move = (from: number, to: number) => {
    const ids = types.map((t) => t.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    const name = types[from]?.name;
    m.reorder.mutate(
      { categorySlug: category.slug, ids },
      {
        onSuccess: () =>
          notify.success("Order saved", {
            id: `type-order-${category.slug}`,
            description: `${name} is now number ${to + 1} in ${groupName}.`,
            undo: () => move(to, from),
          }),
        onError: (err) => notify.error(err, { id: `type-order-${category.slug}`, title: "Order not saved", retry: () => move(from, to) }),
      },
    );
  };

  return (
    <section className="rounded-md bg-paper p-3">
      <h4 className="mb-2 text-[15px] font-bold">{groupName}</h4>
      {types.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {types.map((t, i) => (
            <ProductTypeRow key={t.id} category={category} type={t} index={i} total={types.length} onMove={move} />
          ))}
        </ul>
      ) : (
        <p className="text-[14px] text-graphite">No menu items yet.</p>
      )}
      {adding ? (
        <div className="mt-2">
          <ProductTypeForm category={category} groupSlug={groupSlug} onDone={() => setAdding(false)} />
        </div>
      ) : (
        groupSlug && (
          <button type="button" onClick={() => setAdding(true)} className={`mt-2 text-[15px] ${textLink}`}>
            Add a menu item<span className="sr-only"> to {groupName}</span>
          </button>
        )
      )}
    </section>
  );
}

/*
  A category's menu items, section by section. A menu item with two or more live products
  opens a page listing them; with one it opens that product.
*/
export default function CategoryMenuItems({ category }: CategoryMenuItemsProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const types = category.types ?? [];
  const loose = types.filter((t) => !t.groupSlug || !category.groups.some((g) => g.slug === t.groupSlug));

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-items`}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 text-[15px] ${textLink}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden className={open ? "rotate-90" : ""}>
          <path d="m9 6 6 6-6 6" />
        </svg>
        {open ? "Hide" : "Show"} menu items ({types.length})
      </button>
      {open && (
        <div id={`${id}-items`} className="mt-3 flex flex-col gap-3">
          <p className="max-w-[70ch] text-[14px] text-graphite">
            What each section lists in the menu. A menu item with two or more live products opens a page listing them; with one it opens
            that product. Put a product in a menu item from its editor (&ldquo;Shown under&rdquo;).
          </p>
          {category.groups.map((g) => (
            <ProductTypesPanel
              key={g.slug}
              category={category}
              groupSlug={g.slug}
              groupName={g.name}
              types={types.filter((t) => t.groupSlug === g.slug)}
            />
          ))}
          {loose.length > 0 && <ProductTypesPanel category={category} groupName="Not in a section" types={loose} />}
        </div>
      )}
    </div>
  );
}
