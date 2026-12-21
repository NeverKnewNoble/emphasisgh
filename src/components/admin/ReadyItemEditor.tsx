"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { ReadyItem } from "@/types/site";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { slugify } from "@/utils/format";
import { SITE_DEFAULTS, saveSiteContent } from "@/utils/siteContent";
import { focus, textLink } from "@/utils/ui";
import PageHeader from "./PageHeader";
import { PhotoStrip, SizeList } from "./ReadyItemParts";
import SaveBar, { EditorSkeleton } from "./SaveBar";
import Switch from "./Switch";

const BACK = { href: "/admin/ready-made", label: "All products for sale" };

const blankItem = (): ReadyItem => ({
  id: `ready-${Date.now()}`,
  slug: "",
  name: "",
  description: "",
  price: 0,
  images: [],
  art: "promo-items",
  sizes: [],
  active: true,
  featured: false,
});

/* the whole product's stock, spelled out: [sold out?, title, what it means] */
const STOCK_CHOICES = [
  [false, "In stock", "Customers can buy it."],
  [true, "Sold out", "It stays on the site marked “Sold out”, but customers can't buy it. Choose “In stock” when it is back."],
] as const;

const toNumber =(v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v)));

interface FormProps {
  initial: ReadyItem;
  isNew: boolean;
  /* every product, so web addresses stay unique and saving updates the list */
  all: ReadyItem[];
}

function ReadyItemForm({ initial, isNew, all }: FormProps) {
  const id = useId();
  const router = useRouter();
  const [item, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(item) !== JSON.stringify(saved);

  const set = (patch: Partial<ReadyItem>) => {
    setDraft((x) => ({ ...x, ...patch }));
    setMessage(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    /* fill in a missing web address from the name */
    const next = { ...item, name: item.name.trim(), slug: slugify(item.slug || item.name) };
    const errs: Record<string, string> = {};
    if (!next.name) errs.name = "Enter the product name.";
    if (!(next.price > 0)) errs.price = "Enter a price above zero.";
    else if (next.was !== undefined && next.was <= next.price) errs.was = "The earlier price should be higher than the price.";
    if (next.slug && all.some((y) => y.id !== next.id && y.slug === next.slug)) errs.slug = "Another product already uses this web address.";
    setErrors(errs);
    setDraft(next);
    if (Object.keys(errs).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    const list = isNew ? [...all, next] : all.map((y) => (y.id === next.id ? next : y));
    try {
      saveSiteContent({ readyItems: list });
    } catch {
      setMessage("Couldn't save: the photos are too large for this browser. Try fewer or smaller photos.");
      return;
    }
    if (isNew) {
      router.replace(`/admin/ready-made/${next.id}?added=1`);
      return;
    }
    setSaved(next);
    setMessage(next.active ? "Saved. The Ready-made page shows these details now." : "Saved. This product is hidden from customers.");
  };

  const title = isNew ? "Add a product for sale" : saved.name || "Untitled product";

  return (
    <form noValidate onSubmit={onSubmit}>
      <PageHeader
        back={BACK}
        title={title}
        description={isNew ? "Add photos, a price and the sizes it comes in. It appears on the Ready-made page once saved." : undefined}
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
                <input id={`${id}-name`} value={item.name} onChange={(e) => set({ name: e.target.value })} aria-invalid={!!errors.name || undefined} className={adminInput} />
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
                <label htmlFor={`${id}-tag`} className={adminLabel}>
                  Type <span className="font-normal text-graphite">(for the filter)</span>
                </label>
                <input
                  id={`${id}-tag`}
                  value={item.tag ?? ""}
                  onChange={(e) => set({ tag: e.target.value || undefined })}
                  placeholder="T-shirts"
                  list={`${id}-tags`}
                  className={adminInput}
                />
                <datalist id={`${id}-tags`}>
                  {[...new Set(all.map((x) => x.tag).filter(Boolean))].map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor={`${id}-slug`} className={adminLabel}>
                  Web address
                </label>
                <div className="flex items-center">
                  <span className="flex h-11 items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] text-graphite">/ready-made/</span>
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
                {errors.was ? <p className={adminError}>{errors.was}</p> : <p className="mt-1.5 text-[14px] text-graphite">Shown crossed out, with the % off.</p>}
              </div>
            </div>
          </section>

          <section aria-labelledby={`${id}-status-title`} className={`${adminPanel} p-5`}>
            <h2 id={`${id}-status-title`} className="text-[17px] font-bold">
              Status
            </h2>
            <div className="mt-4 flex flex-col gap-4 text-[15px]">
              <label className="flex items-center justify-between gap-3 font-semibold">
                On the site
                <Switch checked={item.active} onChange={(active) => set({ active })} label="Show on the site" />
              </label>
              <label className="flex items-center justify-between gap-3 font-semibold">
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
                <input id={`${id}-stock`} value={item.stockNote ?? ""} onChange={(e) => set({ stockNote: e.target.value || undefined })} placeholder="Only 4 left" className={adminInput} />
                <p className="mt-1.5 text-[14px] text-graphite">For example “Only 4 left”. Hidden while it is sold out.</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SaveBar
        dirty={dirty}
        message={message}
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
export default function ReadyItemEditor({ itemId, added }: { itemId?: string; added?: boolean }) {
  const content = useLoadedSiteContent();
  if (!content) return <EditorSkeleton />;
  const all = content.readyItems ?? SITE_DEFAULTS.readyItems;

  if (!itemId) return <ReadyItemForm initial={blankItem()} isNew all={all} />;

  const item = all.find((x) => x.id === itemId);
  if (!item)
    return (
      <>
        <PageHeader back={BACK} title="Product not found" />
        <p className="text-[16px] text-graphite">
          It may have been deleted.{" "}
          <Link href={BACK.href} className={`font-semibold text-cyan-ink underline ${focus}`}>
            See all products for sale
          </Link>
        </p>
      </>
    );
  return (
    <>
      {added && <p className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink">Product added.</p>}
      <ReadyItemForm key={item.id} initial={item} isNew={false} all={all} />
    </>
  );
}
