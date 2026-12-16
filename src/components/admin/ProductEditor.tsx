"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useAdminVariations } from "@/hooks/useAdmin";
import { useSiteContent } from "@/hooks/useSiteContent";
import ProductArt from "@/components/products/ProductArt";
import type { PublishState, ProductEditorProps } from "@/types/admin";
import type { QuantityTier } from "@/types/product";
import type { PhotoDefaults, PhotoFit, PhotoShape } from "@/types/site";
import { FIT_LABELS, PHOTO_SIZES, fitImage, isPicture } from "@/utils/imageFit";
import { saveSiteContent } from "@/utils/siteContent";
import { formatCedi, slugify } from "@/utils/format";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import PageHeader from "./PageHeader";

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";
const panel = "rounded-md bg-white ring-1 ring-line";
const legend = "text-[17px] font-bold";

/* a photo as chosen (kept so it can be refitted) and fitted to the standard size */
interface Photo {
  id: string;
  file: File;
  url: string;
  name: string;
}

let photoKey = 0;

export default function ProductEditor({ product, categories, variations: sampleVariations }: ProductEditorProps) {
  const id = useId();
  // includes variations added on the Variations page; skip ones still without choices
  const variations = useAdminVariations(sampleVariations).filter((v) => v.choices.length > 0);
  const router = useRouter();
  const isNew = !product;

  // TODO: save to the database and upload photos to storage; edits last for this visit only
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [description, setDescription] = useState(product?.description ?? "");
  const [categorySlug, setCategorySlug] = useState(product?.categorySlug ?? categories[0]?.slug ?? "");
  const [group, setGroup] = useState(product?.groupName ?? categories[0]?.groups[0] ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [unitLabel, setUnitLabel] = useState(product?.unitLabel ?? "piece");
  const [tiers, setTiers] = useState<QuantityTier[]>(product?.tiers ?? [{ qty: 1, discount: 0 }]);
  const [chosen, setChosen] = useState<string[]>(product?.variationIds ?? []);
  const [status, setStatus] = useState<PublishState>(product?.status ?? "draft");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [fitting, setFitting] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoDefaults = useSiteContent().photoDefaults;
  const size = PHOTO_SIZES[photoDefaults.shape];

  /* fit new files, or refit every photo after the size setting changes */
  const fitPhotos = async (list: { id: string; file: File; name: string }[], settings: PhotoDefaults) => {
    const { width, height } = PHOTO_SIZES[settings.shape];
    setFitting(true);
    try {
      return await Promise.all(list.map(async (p) => ({ ...p, url: await fitImage(p.file, { width, height, fit: settings.fit }) })));
    } finally {
      setFitting(false);
    }
  };

  const addPhotos = async (files: File[]) => {
    const pictures = files.filter(isPicture);
    setPhotoError(pictures.length < files.length ? "Some files were skipped: choose JPG, PNG or WebP pictures." : null);
    const fitted = await fitPhotos(pictures.map((file) => ({ id: `p${photoKey++}`, file, name: file.name })), photoDefaults);
    setPhotos((ps) => [...ps, ...fitted]);
  };

  /* the size is a shop-wide setting: changing it here changes it for every product */
  const changeSize = async (patch: Partial<PhotoDefaults>) => {
    const next = { ...photoDefaults, ...patch };
    saveSiteContent({ photoDefaults: next });
    if (photos.length) setPhotos(await fitPhotos(photos, next));
  };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const category = categories.find((c) => c.slug === categorySlug);
  const priceNumber = Number(price);
  const best = tiers.length ? tiers[tiers.length - 1] : undefined;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Enter a product name.";
    if (!slug.trim()) next.slug = "Enter a web address for the product.";
    if (!(priceNumber > 0)) next.price = "Enter a price above zero.";
    if (!unitLabel.trim()) next.unit = "Enter what one unit is called, such as piece or card.";
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage(null);
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    setMessage(isNew ? `${name} added as ${status === "published" ? "a live product" : "a draft"}.` : "Changes saved.");
  };

  const fieldError = (key: string) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
        {errors[key]}
      </p>
    ) : null;

  return (
    <form onSubmit={save} noValidate>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={isNew ? "Add a product" : name || "Untitled product"}
        description={isNew ? "Fill in the details customers see, then save it as a draft or put it live." : `${product.id}, in ${product.categoryName}`}
        actions={
          !isNew && (
            <Link href={`/shop/${product.categorySlug}/${product.slug}`} target="_blank" className={ghostButton}>
              View in shop
            </Link>
          )
        }
      />

      <p role="status" className="mb-5 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Basics */}
          <fieldset className={`${panel} min-w-0 px-5 pt-4 pb-5`}>
            <legend className={`${legend} float-left mb-4 w-full`}>Details</legend>
            <div className="clear-both flex flex-col gap-4">
              <div>
                <label htmlFor={`${id}-name`} className="mb-1.5 block text-[15px] font-semibold">
                  Product name
                </label>
                <input
                  id={`${id}-name`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugTouched) setSlug(slugify(e.target.value));
                  }}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? `${id}-name-error` : undefined}
                  className={input}
                />
                {fieldError("name")}
              </div>
              <div>
                <label htmlFor={`${id}-slug`} className="mb-1.5 block text-[15px] font-semibold">
                  Web address
                </label>
                <div className="flex">
                  <span aria-hidden className="flex items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] whitespace-nowrap text-graphite">
                    /shop/{categorySlug}/
                  </span>
                  <input
                    id={`${id}-slug`}
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugify(e.target.value));
                    }}
                    aria-invalid={!!errors.slug}
                    aria-describedby={errors.slug ? `${id}-slug-error` : undefined}
                    className={`${input} min-w-0 rounded-l-none`}
                  />
                </div>
                {fieldError("slug")}
              </div>
              <div>
                <label htmlFor={`${id}-description`} className="mb-1.5 block text-[15px] font-semibold">
                  Description
                </label>
                <textarea
                  id={`${id}-description`}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-line px-3 py-2.5 text-[16px] leading-relaxed outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-category`} className="mb-1.5 block text-[15px] font-semibold">
                    Category
                  </label>
                  <select
                    id={`${id}-category`}
                    value={categorySlug}
                    onChange={(e) => {
                      setCategorySlug(e.target.value);
                      setGroup(categories.find((c) => c.slug === e.target.value)?.groups[0] ?? "");
                    }}
                    className={input}
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${id}-group`} className="mb-1.5 block text-[15px] font-semibold">
                    Section
                  </label>
                  <select id={`${id}-group`} value={group} onChange={(e) => setGroup(e.target.value)} className={input}>
                    {category?.groups.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </fieldset>

          {/* Photos */}
          <fieldset className={`${panel} min-w-0 px-5 pt-4 pb-5`}>
            <legend className={`${legend} float-left mb-1 w-full`}>Photos</legend>
            <p className="clear-both mb-4 text-[15px] text-graphite">
              The first photo is the main one in the shop. Upload any size: every photo is fitted to the size below, so they all line up.
            </p>

            <div className="mb-5 grid gap-4 rounded-md bg-paper p-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-shape`} className="mb-1.5 block text-[15px] font-semibold">
                  Photo size
                </label>
                <select
                  id={`${id}-shape`}
                  value={photoDefaults.shape}
                  onChange={(e) => changeSize({ shape: e.target.value as PhotoShape })}
                  className={input}
                >
                  {(Object.keys(PHOTO_SIZES) as PhotoShape[]).map((s) => (
                    <option key={s} value={s}>
                      {PHOTO_SIZES[s].label}
                    </option>
                  ))}
                </select>
              </div>
              <fieldset>
                <legend className="mb-1.5 text-[15px] font-semibold">How photos fit</legend>
                <div className="flex flex-col gap-1.5">
                  {(Object.keys(FIT_LABELS) as PhotoFit[]).map((f) => (
                    <label key={f} className="flex cursor-pointer items-start gap-2 text-[15px]">
                      <input
                        type="radio"
                        name={`${id}-fit`}
                        checked={photoDefaults.fit === f}
                        onChange={() => changeSize({ fit: f })}
                        className="mt-1 accent-ink"
                      />
                      <span>
                        <span className="font-semibold">{FIT_LABELS[f].label}</span>
                        <span className="block text-[14px] text-graphite">{FIT_LABELS[f].detail}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="text-[14px] text-graphite sm:col-span-2">This is the default for every product. Photos already added here are refitted when you change it.</p>
            </div>

            {photoError && <p role="alert" className="mb-3 text-[14px] font-semibold text-[#c8102e]">{photoError}</p>}
            <p role="status" className="sr-only">{fitting ? "Fitting photos" : ""}</p>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" style={{ ["--photo-ratio" as string]: `${size.width} / ${size.height}` }}>
              {!isNew && photos.length === 0 && (
                <li className="relative aspect-(--photo-ratio) rounded-md bg-paper p-2 ring-1 ring-line">
                  <ProductArt kind={product.art} color={product.color} />
                  <span className="absolute bottom-1.5 left-1.5 rounded bg-white px-1.5 py-0.5 text-[12px] font-semibold">Current</span>
                </li>
              )}
              {photos.map((p, i) => (
                <li key={p.id} className="relative aspect-(--photo-ratio) overflow-hidden rounded-md bg-paper ring-1 ring-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local previews of files not uploaded yet */}
                  <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded bg-white px-1.5 py-0.5 text-[12px] font-semibold">Main</span>}
                  <button
                    type="button"
                    onClick={() => setPhotos((ps) => ps.filter((x) => x.id !== p.id))}
                    className={`absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-white text-[16px] shadow ${focus}`}
                  >
                    <span aria-hidden>×</span>
                    <span className="sr-only">Remove {p.name}</span>
                  </button>
                </li>
              ))}
              <li>
                <label
                  htmlFor={`${id}-photos`}
                  className="flex aspect-(--photo-ratio) cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-line text-center text-[14px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink has-focus-visible:border-cyan"
                >
                  <span aria-hidden className="text-[25px] leading-none">+</span>
                  {fitting ? "Fitting…" : "Add photos"}
                  <input
                    id={`${id}-photos`}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      e.target.value = "";
                      addPhotos(files);
                    }}
                  />
                </label>
              </li>
            </ul>
          </fieldset>

          {/* Pricing */}
          <fieldset className={`${panel} min-w-0 px-5 pt-4 pb-5`}>
            <legend className={`${legend} float-left mb-4 w-full`}>Price</legend>
            <div className="clear-both grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-price`} className="mb-1.5 block text-[15px] font-semibold">
                  Price for one unit
                </label>
                <div className="flex">
                  <span aria-hidden className="flex items-center rounded-l-md border border-r-0 border-line bg-paper px-3 text-[15px] text-graphite">
                    GH₵
                  </span>
                  <input
                    id={`${id}-price`}
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))}
                    aria-invalid={!!errors.price}
                    aria-describedby={errors.price ? `${id}-price-error` : undefined}
                    className={`${input} rounded-l-none`}
                  />
                </div>
                {fieldError("price")}
              </div>
              <div>
                <label htmlFor={`${id}-unit`} className="mb-1.5 block text-[15px] font-semibold">
                  One unit is a
                </label>
                <input
                  id={`${id}-unit`}
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  placeholder="piece, card, banner"
                  aria-invalid={!!errors.unit}
                  aria-describedby={errors.unit ? `${id}-unit-error` : undefined}
                  className={input}
                />
                {fieldError("unit")}
              </div>
            </div>

            <h3 className="mt-6 text-[16px] font-semibold">Bulk discounts</h3>
            <p className="mt-0.5 text-[15px] text-graphite">Lower the price per unit when customers order more.</p>
            <table className="mt-3 w-full text-[15px]">
              <thead className="text-left text-[14px] text-graphite">
                <tr>
                  <th scope="col" className="pb-2 font-semibold">From quantity</th>
                  <th scope="col" className="pb-2 font-semibold">Discount</th>
                  <th scope="col" className="pb-2 font-semibold">Price each</th>
                  <th scope="col" className="pb-2"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((t, i) => (
                  <tr key={i}>
                    <td className="py-1 pr-3">
                      <input
                        aria-label={`Quantity for discount ${i + 1}`}
                        inputMode="numeric"
                        value={t.qty}
                        onChange={(e) => setTiers((ts) => ts.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))}
                        className={`${input} h-10 max-w-28`}
                      />
                    </td>
                    <td className="py-1 pr-3">
                      <div className="flex max-w-28 items-center">
                        <input
                          aria-label={`Discount ${i + 1} in percent`}
                          inputMode="numeric"
                          value={Math.round(t.discount * 100)}
                          onChange={(e) =>
                            setTiers((ts) => ts.map((x, j) => (j === i ? { ...x, discount: Math.min(90, Number(e.target.value.replace(/\D/g, "")) || 0) / 100 } : x)))
                          }
                          className={`${input} h-10 rounded-r-none`}
                        />
                        <span aria-hidden className="flex h-10 items-center rounded-r-md border border-l-0 border-line bg-paper px-2.5 text-graphite">
                          %
                        </span>
                      </div>
                    </td>
                    <td className="py-1 pr-3 text-ink/80">{priceNumber > 0 ? formatCedi(Math.round(priceNumber * (1 - t.discount) * 100) / 100) : "–"}</td>
                    <td className="py-1 text-right">
                      {tiers.length > 1 && (
                        <button type="button" onClick={() => setTiers((ts) => ts.filter((_, j) => j !== i))} className={`rounded-sm text-[15px] font-semibold text-graphite hover:text-ink ${focus}`}>
                          Remove<span className="sr-only"> discount {i + 1}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              onClick={() => setTiers((ts) => [...ts, { qty: (ts[ts.length - 1]?.qty ?? 0) * 2 || 10, discount: Math.min(0.9, (ts[ts.length - 1]?.discount ?? 0) + 0.05) }])}
              className={`mt-3 text-[15px] ${textLink}`}
            >
              Add a discount
            </button>
          </fieldset>

          {/* Variations */}
          <fieldset className={`${panel} min-w-0 px-5 pt-4 pb-5`}>
            <legend className={`${legend} float-left mb-1 w-full`}>Variations</legend>
            <p className="clear-both mb-4 text-[15px] text-graphite">
              The choices customers make on the product page.{" "}
              <Link href="/admin/variations" className={textLink}>
                Manage variations
              </Link>
            </p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {variations.map((v) => (
                <li key={v.id}>
                  <label className="flex h-full cursor-pointer gap-3 rounded-md px-3.5 py-3 ring-1 ring-line transition-colors hover:ring-ink/30 has-checked:bg-cyan/5 has-checked:ring-2 has-checked:ring-cyan">
                    <input
                      type="checkbox"
                      checked={chosen.includes(v.id)}
                      onChange={(e) => setChosen((c) => (e.target.checked ? [...c, v.id] : c.filter((x) => x !== v.id)))}
                      className="mt-0.5 size-4.5 shrink-0 accent-ink"
                    />
                    <span className="min-w-0">
                      <span className="block text-[16px] font-semibold">{v.name}</span>
                      <span className="block truncate text-[14px] text-graphite">{v.choices.map((c) => c.label).join(", ")}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        </div>

        {/* Side column */}
        <div className="flex flex-col gap-6 xl:sticky xl:top-10 xl:self-start">
          <fieldset className={`${panel} min-w-0 px-5 pt-4 pb-5`}>
            <legend className={`${legend} float-left mb-3 w-full`}>Visibility</legend>
            <div className="clear-both flex flex-col gap-2">
              {(
                [
                  ["published", "Live", "Customers can find and order it."],
                  ["draft", "Draft", "Hidden from the shop while you work on it."],
                ] as const
              ).map(([value, label, hint]) => (
                <label key={value} className="flex cursor-pointer gap-3 rounded-md px-3.5 py-3 ring-1 ring-line has-checked:ring-2 has-checked:ring-ink">
                  <input type="radio" name="status" checked={status === value} onChange={() => setStatus(value)} className="mt-1 size-4 accent-ink" />
                  <span>
                    <span className="block text-[16px] font-semibold">{label}</span>
                    <span className="block text-[14px] text-graphite">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <section aria-label="Shop preview" className={`${panel} p-5`}>
            <p className="text-[14px] font-semibold text-graphite">How it looks in the shop</p>
            <div className={`mt-3 overflow-hidden rounded-md bg-paper ${photos[0] ? "" : "p-[12%]"}`} style={{ aspectRatio: `${size.width} / ${size.height}` }}>
              {photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- local preview
                <img src={photos[0].url} alt="" className="h-full w-full object-cover" />
              ) : (
                <ProductArt kind={product?.art ?? "promo-items"} color={product?.color} />
              )}
            </div>
            <p className="mt-3 text-[17px] font-semibold">{name || "Product name"}</p>
            <p className="text-[15px] text-graphite">
              {priceNumber > 0 ? `From ${formatCedi(priceNumber)} each` : "Add a price"}
              {best && best.discount > 0 && priceNumber > 0 && `, ${formatCedi(Math.round(priceNumber * (1 - best.discount) * 100) / 100)} from ${best.qty}`}
            </p>
          </section>

          <div className="flex flex-col gap-3">
            <button type="submit" className={`${primaryButton} w-full`}>
              {isNew ? (status === "published" ? "Add and put live" : "Save as draft") : "Save changes"}
            </button>
            {!isNew &&
              (confirmDelete ? (
                <div className="rounded-md bg-white p-4 text-[15px] ring-1 ring-[#c8102e]/40">
                  <p className="font-semibold">Delete {name}?</p>
                  <p className="mt-1 text-graphite">Customers won&rsquo;t be able to find or order it. Past orders keep their details.</p>
                  <div className="mt-3 flex gap-3">
                    <button type="button" onClick={() => router.push("/admin/products")} className={`rounded-full bg-[#c8102e] px-4 py-2 font-semibold text-white ${focus}`}>
                      Delete product
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(false)} autoFocus className={`${ghostButton} px-4 py-2 text-[15px]`}>
                      Keep it
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className={`rounded-sm py-2 text-[15px] font-semibold text-[#c8102e] hover:underline ${focus}`}>
                  Delete product
                </button>
              ))}
          </div>
        </div>
      </div>
    </form>
  );
}
