"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { readyItemsCollection, readySectionsCollection } from "@/queries/admin";
import { adminReadyItemsService } from "@/services";
import type { FormProps, ReadyItemEditorProps } from "@/types/admin";
import type { ReadyItem } from "@/types/site";
import { isNotFound, saveFailure } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { slugify, toNumber } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { blankItem, toReadyItemInput } from "@/utils/readyItems";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import { QueryErrorNote } from "./collection/ItemPage";
import PageHeader from "./PageHeader";
import { PhotoStrip, SizeList } from "./ReadyItemParts";
import ReadyColorList from "./ready/ReadyColorList";
import SectionSelect from "./ready/SectionSelect";
import SaveBar from "./SaveBar";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";
import ItemNotFound from "@/components/empty-state/admin/ItemNotFound";
import Switch from "./Switch";

const BACK = { href: "/admin/ready-made", label: "All products for sale" };

/* the whole product's stock, spelled out: [sold out?, title, what it means] */
const STOCK_CHOICES = [
  [false, "In stock", "Customers can buy it."],
  [true, "Sold out", "It stays on the site marked “Sold out”, but customers can't buy it. Choose “In stock” when it is back."],
] as const;

function ReadyItemForm({ initial, isNew, all, sections }: FormProps) {
  const id = useId();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const writes = useCollectionWrites(readyItemsCollection.keys, adminReadyItemsService);
  // new photos stay in the page until Save, then go to Blob one at a time
  const pictures = usePendingPictures("ready_image");
  const [uploading, setUploading] = useState(false);
  const toastId = `${id}-save`;
  const [item, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(item) !== JSON.stringify(saved);

  const set = (patch: Partial<ReadyItem>) => {
    setDraft((x) => ({ ...x, ...patch }));
    setMessage(null);
  };

  /* the page of a product customers can see, in a new tab (the admin stays open) */
  const viewInShop = (x: ReadyItem) => (x.active ? { label: "View in shop", onClick: () => window.open(`/ready-made/${x.slug}`, "_blank", "noopener") } : undefined);

  /* uploads the photos (and colour photos) not saved yet, in order; each address is written back
     straight away so "Try again" after a failure doesn't upload the same photo twice */
  const uploadPhotos = async (next: ReadyItem) => {
    const waiting = next.images.filter(isPendingPicture).length + next.colors.filter((c) => isPendingPicture(c.image)).length;
    if (!waiting) return next;
    notify.loading(waiting > 1 ? `Uploading ${waiting} photos…` : "Uploading photo…", { id: toastId });
    setUploading(true);
    const images = [...next.images];
    const colors = [...next.colors];
    try {
      for (const [i, src] of images.entries()) {
        if (!isPendingPicture(src)) continue;
        images[i] = (await pictures.upload(src, next.slug || "photo")) ?? src;
        const done = [...images];
        setDraft((x) => ({ ...x, images: done }));
      }
      for (const [i, c] of colors.entries()) {
        if (!isPendingPicture(c.image)) continue;
        const url = await pictures.upload(c.image, `${next.slug || "photo"}-${c.id}`);
        colors[i] = { ...c, image: url ?? c.image };
        const done = colors[i];
        setDraft((x) => ({ ...x, colors: x.colors.map((y) => (y.id === done.id && y.image === c.image ? done : y)) }));
      }
    } finally {
      setUploading(false);
    }
    return { ...next, images, colors };
  };

  const save = async (draft: ReadyItem) => {
    try {
      const next = await uploadPhotos(draft);
      const body = toReadyItemInput(next);
      const result = isNew ? await writes.create.mutateAsync(body) : await writes.update.mutateAsync({ id: next.id, patch: body });
      notify.success(isNew ? "Product added" : "Changes saved", {
        id: toastId,
        description: result.active ? result.name : `${result.name} is hidden from customers`,
        action: viewInShop(result),
      });
      if (isNew) {
        router.replace(`/admin/ready-made/${result.id}?added=1`);
        return;
      }
      setSaved(result);
      setDraft(result);
      setMessage(result.active ? "Saved. The Shop page shows these details now." : "Saved. This product is hidden from customers.");
    } catch (err) {
      const failed = saveFailure(err);
      setErrors(failed.fields);
      setMessage(failed.message);
      const first = Object.keys(failed.fields)[0];
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      /* field errors stay next to their fields; the toast points at them */
      if (first) notify.error(err, { id: toastId, title: "Check the highlighted fields" });
      else
        notify.error(err, {
          id: toastId,
          title: isNew ? "Couldn’t add the product" : "Couldn’t save your changes",
          retry: () => form.current?.requestSubmit(), // the current form, with any photos already uploaded
        });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading || writes.create.isPending || writes.update.isPending) return;
    /* fill in a missing web address from the name */
    const next = {
      ...item,
      name: item.name.trim(),
      slug: slugify(item.slug || item.name),
      colors: item.colors.map((c) => ({ ...c, name: c.name.trim() })),
    };
    const errs: Record<string, string> = {};
    if (!next.name) errs.name = "Enter the product name.";
    if (!(next.price > 0)) errs.price = "Enter a price above zero.";
    else if (next.was !== undefined && next.was <= next.price) errs.was = "The earlier price should be higher than the price.";
    if (next.slug && all.some((y) => y.id !== next.id && y.slug === next.slug)) errs.slug = "Another product already uses this web address.";
    if (next.colors.some((c) => !c.name)) errs.colors = "Give every colour a name, or remove it.";
    else if (new Set(next.colors.map((c) => c.name.toLowerCase())).size !== next.colors.length) errs.colors = "Each colour can only be listed once.";
    setErrors(errs);
    setDraft(next);
    if (Object.keys(errs).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(errs)[0]}`)?.focus();
      notify.warning("Check the highlighted fields", { id: "admin-form-check" });
      return;
    }
    await save(next);
  };

  const title = isNew ? "Add a product for sale" : saved.name || "Untitled product";

  return (
    <form ref={form} noValidate onSubmit={onSubmit}>
      <PageHeader
        back={BACK}
        title={title}
        description={isNew ? "Add photos, a price and the sizes it comes in. It appears on the Shop page once saved." : undefined}
        actions={
          !isNew &&
          saved.active && (
            <Link href={`/ready-made/${saved.slug}`} target="_blank" className={textLink}>
              View on the site
            </Link>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby={`${id}-photos-title`} className={`${adminPanel} p-5`}>
            <h2 id={`${id}-photos-title`} className="sr-only">
              Photos
            </h2>
            <PhotoStrip item={item} onChange={(images) => set({ images })} />
          </section>

          <section aria-labelledby={`${id}-details`} className={`${adminPanel} p-5`}>
            <h2 id={`${id}-details`} className="text-[17px] font-bold">
              Details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-name`} className={adminLabel}>
                  Product name
                </label>
                <input
                  id={`${id}-name`}
                  value={item.name}
                  onChange={(e) => set({ name: e.target.value })}
                  aria-invalid={!!errors.name || undefined}
                  className={adminInput}
                />
                {errors.name && <p className={adminError}>{errors.name}</p>}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-desc`} className={adminLabel}>
                  Description
                </label>
                <textarea
                  id={`${id}-desc`}
                  rows={4}
                  value={item.description}
                  onChange={(e) => set({ description: e.target.value })}
                  placeholder="Material, fit, how it's printed, care…"
                  className={adminTextarea}
                />
              </div>
              <div>
                <SectionSelect
                  id={`${id}-sectionId`}
                  value={item.sectionId}
                  sections={sections}
                  onChange={(sectionId) => set({ sectionId })}
                  error={errors.sectionId}
                />
                {item.tag && (
                  /* the free-text type from before Shop sections; kept until it is removed */
                  <p className="mt-2 text-[14px] text-graphite">
                    Old type: <span className="font-semibold text-ink">{item.tag}</span>{" "}
                    <button type="button" onClick={() => set({ tag: undefined })} className={`${textLink} text-[14px]`}>
                      Remove
                    </button>
                  </p>
                )}
              </div>
              <div>
                <label htmlFor={`${id}-slug`} className={adminLabel}>
                  Web address
                </label>
                <div className="flex items-center">
                  <span className="flex h-11 items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] text-graphite">
                    /ready-made/
                  </span>
                  <input
                    id={`${id}-slug`}
                    value={item.slug}
                    onChange={(e) => set({ slug: e.target.value })}
                    placeholder={slugify(item.name) || "from-the-name"}
                    aria-invalid={!!errors.slug || undefined}
                    className={`${adminInput} rounded-l-none`}
                  />
                </div>
                {errors.slug && <p className={adminError}>{errors.slug}</p>}
              </div>
            </div>
          </section>

          <section aria-label="Sizes" className={`${adminPanel} p-5`}>
            <SizeList item={item} onChange={(sizes) => set({ sizes })} />
          </section>

          <section id={`${id}-colors`} tabIndex={-1} aria-label="Colours" className={`${adminPanel} p-5 outline-none`}>
            <ReadyColorList colors={item.colors} onChange={(colors) => set({ colors })} error={errors.colors} />
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section aria-labelledby={`${id}-price-title`} className={`${adminPanel} p-5`}>
            <h2 id={`${id}-price-title`} className="text-[17px] font-bold">
              Price
            </h2>
            <div className="mt-4 flex flex-col gap-4">
              <div>
                <label htmlFor={`${id}-price`} className={adminLabel}>
                  Price (GH₵)
                </label>
                <input
                  id={`${id}-price`}
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={item.price || ""}
                  onChange={(e) => set({ price: toNumber(e.target.value) ?? 0 })}
                  aria-invalid={!!errors.price || undefined}
                  className={adminInput}
                />
                {errors.price && <p className={adminError}>{errors.price}</p>}
              </div>
              <div>
                <label htmlFor={`${id}-was`} className={adminLabel}>
                  Earlier price (GH₵) <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input
                  id={`${id}-was`}
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={item.was ?? ""}
                  onChange={(e) => set({ was: toNumber(e.target.value) })}
                  aria-invalid={!!errors.was || undefined}
                  className={adminInput}
                />
                {errors.was ? (
                  <p className={adminError}>{errors.was}</p>
                ) : (
                  <p className="mt-1.5 text-[14px] text-graphite">Shown crossed out, with the % off.</p>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby={`${id}-status-title`} className={`${adminPanel} p-5`}>
            <h2 id={`${id}-status-title`} className="text-[17px] font-bold">
              Status
            </h2>
            <div className="mt-4 flex flex-col gap-4 text-[15px]">
              <label className="flex cursor-pointer items-center justify-between gap-3 font-semibold">
                On the site
                <Switch checked={item.active} onChange={(active) => set({ active })} label="Show on the site" />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 font-semibold">
                Featured on the home page
                <Switch checked={item.featured} onChange={(featured) => set({ featured })} label="Feature on the home page" />
              </label>
              <fieldset className="border-t border-line pt-4">
                <legend className="mb-2 text-[15px] font-semibold">Is it in stock?</legend>
                <div className="flex flex-col gap-2">
                  {STOCK_CHOICES.map(([soldOut, title, hint]) => (
                    <label
                      key={title}
                      className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 has-focus-visible:outline-2 has-focus-visible:outline-cyan ${
                        !!item.soldOut === soldOut ? (soldOut ? "border-[#c8102e] bg-[#c8102e]/4" : "border-[#1a7f37] bg-[#1a7f37]/5") : "border-line bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`${id}-stock-status`}
                        checked={!!item.soldOut === soldOut}
                        onChange={() => set({ soldOut: soldOut || undefined })}
                        className="mt-1 size-4.5 accent-ink"
                      />
                      <span>
                        <span className={`block text-[16px] font-bold ${soldOut ? "text-[#c8102e]" : "text-[#1a7f37]"}`}>{title}</span>
                        <span className="block text-[14px] text-graphite">{hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {!item.soldOut && item.sizes.length > 0 && item.sizes.every((s) => s.soldOut) && (
                  <p className="mt-2 text-[14px] font-semibold text-[#c8102e]">Every size is marked sold out, so customers can&apos;t buy it yet.</p>
                )}
              </fieldset>
              <div>
                <label htmlFor={`${id}-stock`} className={adminLabel}>
                  Note under the price <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input
                  id={`${id}-stock`}
                  value={item.stockNote ?? ""}
                  onChange={(e) => set({ stockNote: e.target.value || undefined })}
                  placeholder="Only 4 left"
                  className={adminInput}
                />
                <p className="mt-1.5 text-[14px] text-graphite">For example “Only 4 left”. Hidden while it is sold out.</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SaveBar
        dirty={dirty}
        message={message}
        busy={uploading ? `Uploading photos… ${Math.round(pictures.progress)}%` : writes.create.isPending || writes.update.isPending ? "Saving…" : null}
        onDiscard={() => {
          if (isNew) return router.push(BACK.href);
          setDraft(saved);
          setErrors({});
          setMessage(null);
        }}
      />
    </form>
  );
}

/* The admin page of one product for sale; leave out itemId to add a new one */
export default function ReadyItemEditor({ itemId, added }: ReadyItemEditorProps) {
  const queryClient = useQueryClient();
  /* every product, so web addresses stay unique; the sections for the Shop section menu */
  const list = useQuery(readyItemsCollection.list());
  const sectionList = useQuery(readySectionsCollection.list());
  /* the menu still works (only "None") if the sections can't be loaded */
  const sections = sectionList.data ?? [];
  const detail = useQuery({ ...readyItemsCollection.detail(itemId ?? "", queryClient), enabled: !!itemId });
  const all = list.data;

  if (list.error && !all) return <QueryErrorNote error={list.error} />;
  if (!all || sectionList.isPending) return <ItemEditorSkeleton label="Loading product" side="fields" mainPanels={3} sidePanels={2} />;
  if (!itemId) return <ReadyItemForm initial={blankItem()} isNew all={all} sections={sections} />;

  const item = detail.data;
  if (!item && detail.error && !isNotFound(detail.error)) return <QueryErrorNote error={detail.error} />;
  if (!item && detail.isPending) return <ItemEditorSkeleton label="Loading product" side="fields" mainPanels={3} sidePanels={2} />;
  if (!item) return <ItemNotFound back={BACK} title="Product not found" linkLabel="See all products for sale" />;
  return (
    <>
      {added && <p className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink">Product added.</p>}
      <ReadyItemForm key={item.id} initial={item} isNew={false} all={all} sections={sections} />
    </>
  );
}
