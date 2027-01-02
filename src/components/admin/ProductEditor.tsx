"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useProductMutations, useSavePhotoDefaults } from "@/hooks/useAdminCatalog";
import { useUpload } from "@/hooks/useUpload";
import ProductArt from "@/components/products/ProductArt";
import { adminQueries } from "@/queries/admin";
import { isApiError, type ProductInput } from "@/services";
import type { CustomSizeDraft, EditorPhoto, EditorVideo, ProductEditorProps, ProductFormProps, PublishState } from "@/types/admin";
import type { QuantityTier } from "@/types/product";
import type { PhotoDefaults, PhotoFit, PhotoShape } from "@/types/site";
import { dataUrlToFile, toCategoryOptions, toEditorPhotos, toFeatures, toPhotoInput, usableVariations } from "@/utils/admin";
import { FIT_LABELS, PHOTO_SIZES, fitImage, isPicture } from "@/utils/imageFit";
import { SITE_DEFAULTS } from "@/utils/siteContent";
import { formatCedi, slugify } from "@/utils/format";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import { AdminLoadError } from "./AdminLoadState";
import ProductEditorSkeleton from "@/components/skeleton/admin/ProductEditorSkeleton";
import PageHeader from "./PageHeader";
import CustomSizeFields, { customSizeErrors, readCustomSize, toCustomSizeDraft } from "./CustomSizeFields";

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";
const panel = "rounded-md bg-white ring-1 ring-line";
const legend = "text-[17px] font-bold";

/* Same rules as checkFile for "product_video" in src/app/api/_lib/uploads.ts */
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_VIDEO_MB = 50;
/* Same limits as productInput.highlights in src/app/api/_lib/admin-catalog.ts */
const MAX_FEATURES = 20;
const MAX_FEATURE_LENGTH = 200;

let photoKey = 0;

/* API field names → this form's field ids */
const FIELD_IDS: Record<string, string> = { name: "name", slug: "slug", price: "price", unitLabel: "unit", categorySlug: "category", groupSlug: "group", customSize: "customSize", video: "video", highlights: "highlights" };

/* Edit: GET /api/admin/products/[code] brings the product and both select lists in one call.
   New: the category and variation lists. */
export default function ProductEditor({ code }: ProductEditorProps) {
  return code ? <EditProduct code={code} /> : <NewProduct />;
}

function EditProduct({ code }: { code: string }) {
  const { data, error, refetch } = useQuery(adminQueries.products.detail(code));
  if (data)
    return <ProductForm key={data.product.id} product={data.product} categories={data.categories} variations={data.variations} />;
  if (error)
    return <AdminLoadError error={error} onRetry={() => refetch()} missing={{ back: { href: "/admin/products", label: "Products" }, noun: "product" }} />;
  return <ProductEditorSkeleton />;
}

function NewProduct() {
  const categories = useQuery(adminQueries.categories());
  const variations = useQuery(adminQueries.variations.list());
  if (categories.data && variations.data)
    return <ProductForm categories={toCategoryOptions(categories.data)} variations={variations.data} />;
  const error = categories.error ?? variations.error;
  if (error)
    return (
      <AdminLoadError
        error={error}
        onRetry={() => {
          void categories.refetch();
          void variations.refetch();
        }}
      />
    );
  return <ProductEditorSkeleton label="Loading the product form" />;
}

function ProductForm({ product, categories, variations: allVariations }: ProductFormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const variations = usableVariations(allVariations);
  const router = useRouter();
  const isNew = !product;
  const { create, update, remove } = useProductMutations();
  const uploader = useUpload("product_image");
  const videoUploader = useUpload("product_video");
  const settings = useQuery(adminQueries.settings());
  const savePhotoDefaults = useSavePhotoDefaults();

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [description, setDescription] = useState(product?.description ?? "");
  /* as typed; split into the list on save, so new lines aren't lost while typing */
  const [features, setFeatures] = useState(product?.highlights.join("\n") ?? "");
  const [categorySlug, setCategorySlug] = useState(product?.categorySlug ?? categories[0]?.slug ?? "");
  const [group, setGroup] = useState(product?.groupName ?? categories[0]?.groups[0] ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [unitLabel, setUnitLabel] = useState(product?.unitLabel ?? "piece");
  const [tiers, setTiers] = useState<QuantityTier[]>(product?.tiers ?? [{ qty: 1, discount: 0 }]);
  const [customSize, setCustomSize] = useState<CustomSizeDraft>(() => toCustomSizeDraft(product?.customSize));
  const [chosen, setChosen] = useState<string[]>(product?.variationIds ?? []);
  const [status, setStatus] = useState<PublishState>(product?.status ?? "draft");
  const [photos, setPhotos] = useState<EditorPhoto[]>(() => toEditorPhotos(product));
  const [fitting, setFitting] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [video, setVideo] = useState<EditorVideo | null>(product?.video ? { url: product.video } : null);
  const videoPreview = video?.file && video.url;
  useEffect(() => () => void (videoPreview && URL.revokeObjectURL(videoPreview)), [videoPreview]);
  const photoDefaults = settings.data?.photo_defaults ?? SITE_DEFAULTS.photoDefaults;
  /* the photo size chosen here but not saved yet; it is saved (for every product) with the product */
  const [sizeDraft, setSizeDraft] = useState<PhotoDefaults | null>(null);
  const photoSize = sizeDraft ?? photoDefaults;
  const sizeChanged = !!sizeDraft && (sizeDraft.shape !== photoDefaults.shape || sizeDraft.fit !== photoDefaults.fit);
  const size = PHOTO_SIZES[photoSize.shape];

  /* fit new files, or refit the photos chosen in this visit after the size setting changes (saved ones keep their size) */
  const fitPhotos = async (list: EditorPhoto[], settings: PhotoDefaults) => {
    const { width, height } = PHOTO_SIZES[settings.shape];
    setFitting(true);
    try {
      return await Promise.all(
        list.map(async (p) => (p.file ? { ...p, uploadId: undefined, url: await fitImage(p.file, { width, height, fit: settings.fit }) } : p)),
      );
    } finally {
      setFitting(false);
    }
  };

  const addPhotos = async (files: File[]) => {
    const pictures = files.filter(isPicture);
    setPhotoError(pictures.length < files.length ? "Some files were skipped: choose JPG, PNG or WebP pictures." : null);
    try {
      const fitted = await fitPhotos(pictures.map((file) => ({ key: `p${photoKey++}`, file, name: file.name, url: "" })), photoSize);
      setPhotos((ps) => [...ps, ...fitted]);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "That picture couldn't be used.");
    }
  };

  /* the size is a shop-wide setting: a change here only previews it (new photos are refitted in the page,
     nothing is uploaded) until Save, which saves it for every product along with this one */
  const changeSize = async (patch: Partial<PhotoDefaults>) => {
    const next = { ...photoSize, ...patch };
    setSizeDraft(next);
    if (photos.some((p) => p.file)) setPhotos(await fitPhotos(photos, next));
  };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  /* nothing is uploaded until Save, as with photos */
  const chooseVideo = (file: File) => {
    const problem = !VIDEO_TYPES.includes(file.type)
      ? "Choose an MP4 or WebM video. iPhone .mov files need converting to MP4 first."
      : file.size > MAX_VIDEO_MB * 1024 * 1024
        ? `That video is ${Math.ceil(file.size / 1024 / 1024)} MB. Choose one under ${MAX_VIDEO_MB} MB.`
        : "";
    setErrors((es) => ({ ...es, video: problem }));
    if (!problem) setVideo({ url: URL.createObjectURL(file), file });
  };

  const category = categories.find((c) => c.slug === categorySlug);
  const priceNumber = Number(price);
  const best = tiers.length ? tiers[tiers.length - 1] : undefined;

  /* new photos go up one at a time before the product is saved; each keeps its upload id */
  const uploadPhotos = async () => {
    const out: EditorPhoto[] = [];
    for (const p of photos) {
      if (!p.file || p.uploadId) {
        out.push(p);
        continue;
      }
      const up = await uploader.upload(dataUrlToFile(p.url, p.name));
      out.push({ ...p, uploadId: up.id });
      // kept straight away, so "Try again" after a failure doesn't upload this one twice
      const done = new Map(out.map((x) => [x.key, x]));
      setPhotos((ps) => ps.map((x) => done.get(x.key) ?? x));
    }
    return out;
  };

  const uploadVideo = async () => {
    if (!video?.file || video.uploadId) return video;
    const up = await videoUploader.upload(video.file);
    const done = { ...video, uploadId: up.id };
    setVideo((v) => (v?.file === video.file ? done : v)); // kept, so "Try again" doesn't upload it twice
    return done;
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    void submit();
  };

  /* one toast per save: "Uploading photos…" (if any are new) turns into the result */
  const submit = async () => {
    const toastId = `product-save-${product?.id ?? "new"}`;
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Enter a product name.";
    if (!slug.trim()) next.slug = "Enter a web address for the product.";
    if (!(priceNumber > 0)) next.price = "Enter a price above zero.";
    if (!unitLabel.trim()) next.unit = "Enter what one unit is called, such as piece or card.";
    const highlights = toFeatures(features);
    const tooLong = highlights.find((h) => h.length > MAX_FEATURE_LENGTH);
    if (tooLong) next.highlights = `Keep each feature under ${MAX_FEATURE_LENGTH} characters. Shorten "${tooLong.slice(0, 40)}…".`;
    else if (highlights.length > MAX_FEATURES) next.highlights = `Up to ${MAX_FEATURES} features. This list has ${highlights.length}.`;
    /* sizes typed the other way round are turned landscape (width the long side) */
    const sized = customSize.on ? readCustomSize(customSize) : null;
    if (sized) {
      Object.assign(next, customSizeErrors(sized));
      if ([sized.minW, sized.minH, sized.maxW, sized.maxH].every(Number.isFinite))
        setCustomSize((d) => ({ ...d, minW: String(sized.minW), minH: String(sized.minH), maxW: String(sized.maxW), maxH: String(sized.maxH) }));
    }
    setErrors(next);
    if (Object.keys(next).length) {
      notify.warning("Check the highlighted fields", { id: toastId, description: Object.values(next)[0] });
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      if (sizeChanged) {
        notify.loading("Saving the photo size…", { id: toastId });
        await savePhotoDefaults.mutateAsync(photoSize);
        setSizeDraft(null);
      }
      if (photos.some((p) => p.file && !p.uploadId)) notify.loading("Uploading photos…", { id: toastId });
      const uploaded = await uploadPhotos();
      if (video?.file && !video.uploadId) notify.loading("Uploading the video…", { id: toastId });
      const savedVideo = await uploadVideo();
      const input: ProductInput = {
        name: name.trim(),
        slug: slug.trim(),
        categorySlug,
        groupSlug: group || null,
        description: description.trim(),
        highlights,
        price: priceNumber,
        unitLabel: unitLabel.trim(),
        tiers,
        customSize: sized,
        variationIds: chosen,
        status,
        photos: toPhotoInput(uploaded),
        video: savedVideo && (savedVideo.uploadId ? { uploadId: savedVideo.uploadId } : { url: savedVideo.url }),
        art: product?.art ?? "promo-items",
        ...(product?.color && { color: product.color }),
      };
      if (isNew) {
        const saved = await create.mutateAsync({ input, options: { categories, variations: allVariations } });
        const live = saved.status === "published";
        /* the toast outlives the page change, so it is the "just added" note */
        notify.success("Product created", {
          id: toastId,
          description: `${saved.name}, ${live ? "live in the shop" : "saved as a draft"}.`,
          action: live
            ? { label: "View in shop", onClick: () => window.open(`/shop/${saved.categorySlug}/${saved.slug}`, "_blank") }
            : { label: "Add another", onClick: () => router.push("/admin/products/new") },
        });
        router.replace(`/admin/products/${saved.id}`);
        return;
      }
      const saved = await update.mutateAsync({ code: product.id, patch: input });
      notify.success("Changes saved", { id: toastId, description: sizeChanged ? `${saved.name}. The photo size is saved for every product.` : saved.name });
    } catch (err) {
      const fields: Record<string, string> = {};
      if (isApiError(err))
        for (const [key, text] of Object.entries(err.fields)) {
          const field = FIELD_IDS[key.split(".")[0]];
          if (field) fields[field] = text;
        }
      setErrors(fields);
      const first = Object.keys(fields)[0];
      if (first) {
        /* server-side field problems stay next to the fields */
        notify.warning("Check the highlighted fields", { id: toastId, description: Object.values(fields)[0] });
        document.getElementById(`${id}-${first}`)?.focus();
      } else
        notify.error(err, {
          id: toastId,
          title: isNew ? "Product not created" : "Changes not saved",
          retry: () => form.current?.requestSubmit(), // the current form, with the photos already uploaded
        });
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async () => {
    if (!product) return;
    try {
      await remove.mutateAsync(product.id);
      notify.success("Product deleted", { description: product.name });
      router.push("/admin/products");
    } catch (err) {
      setConfirmDelete(false);
      notify.error(err, { title: "Product not deleted", retry: () => void deleteProduct() });
    }
  };

  const fieldError = (key: string) =>
    errors[key] ? (
      <p id={`${id}-${key}-error`} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
        {errors[key]}
      </p>
    ) : null;

  return (
    <form ref={form} onSubmit={save} noValidate>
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
              <div>
                <label htmlFor={`${id}-highlights`} className="mb-1.5 block text-[15px] font-semibold">
                  Features <span className="font-normal text-graphite">(optional)</span>
                </label>
                <textarea
                  id={`${id}-highlights`}
                  rows={5}
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                  placeholder={"High-quality, full-colour printing\nDurable materials for indoor and outdoor use"}
                  aria-invalid={!!errors.highlights || undefined}
                  aria-describedby={errors.highlights ? `${id}-highlights-error` : `${id}-highlights-hint`}
                  className="w-full rounded-md border border-line px-3 py-2.5 text-[16px] leading-relaxed outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]"
                />
                {fieldError("highlights") ?? (
                  <p id={`${id}-highlights-hint`} className="mt-1.5 text-[14px] text-graphite">
                    One per line, up to {MAX_FEATURES}. Shown as a bullet list lower on the product page.
                  </p>
                )}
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
                  value={photoSize.shape}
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
                        checked={photoSize.fit === f}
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
              {sizeChanged && (
                <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-orange/40 bg-orange/10 px-3 py-2 text-[14px] font-semibold text-[#b34700] sm:col-span-2">
                  <span>Unsaved: press {isNew ? "Save" : "Save changes"} to apply this photo size to every product.</span>
                  <button type="button" onClick={() => void changeSize(photoDefaults)} className={`rounded-sm underline underline-offset-4 hover:text-ink ${focus}`}>
                    Keep the saved size
                  </button>
                </p>
              )}
            </div>

            {photoError && <p role="alert" className="mb-3 text-[14px] font-semibold text-[#c8102e]">{photoError}</p>}
            {!fitting && photos.some((p) => p.file && !p.uploadId) && (
              <p role="status" className="mb-3 rounded-md border border-orange/40 bg-orange/10 px-3 py-2 text-[14px] font-semibold text-[#b34700]">
                Save changes to apply the new photos.
              </p>
            )}
            <p role="status" className="sr-only">{fitting ? "Fitting photos" : ""}</p>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" style={{ ["--photo-ratio" as string]: `${size.width} / ${size.height}` }}>
              {!isNew && photos.length === 0 && (
                <li className="relative aspect-(--photo-ratio) rounded-md bg-paper p-2 ring-1 ring-line">
                  <ProductArt kind={product.art} color={product.color} />
                  <span className="absolute bottom-1.5 left-1.5 rounded bg-white px-1.5 py-0.5 text-[12px] font-semibold">Current</span>
                </li>
              )}
              {photos.map((p, i) => (
                <li key={p.key} className="relative aspect-(--photo-ratio) overflow-hidden rounded-md bg-paper ring-1 ring-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- saved photos and local previews of files not uploaded yet */}
                  <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded bg-white px-1.5 py-0.5 text-[12px] font-semibold">Main</span>}
                  <button
                    type="button"
                    onClick={() => setPhotos((ps) => ps.filter((x) => x.key !== p.key))}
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
                  {fitting ? "Fitting…" : uploader.isUploading ? `Uploading… ${Math.round(uploader.progress)}%` : "Add photos"}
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

            <div className="mt-6 border-t border-line pt-5">
              <p className="text-[15px] font-semibold">
                Video <span className="font-normal text-graphite">(optional)</span>
              </p>
              <p id={`${id}-video-hint`} className="mt-1 mb-3 text-[14px] text-graphite">
                One MP4 or WebM video, up to {MAX_VIDEO_MB} MB. Customers see it after the photos on the product page. Convert iPhone .mov files to MP4 first.
              </p>
              {video && <video src={video.url} controls playsInline preload="metadata" aria-label="Product video" className="mb-3 aspect-video w-full max-w-md rounded-md bg-ink object-contain" />}
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor={`${id}-video`}
                  className="inline-flex h-10 cursor-pointer items-center rounded-md border border-line bg-white px-3.5 text-[15px] font-semibold transition-colors hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-cyan"
                >
                  {videoUploader.isUploading ? `Uploading… ${Math.round(videoUploader.progress)}%` : video ? "Replace video" : "Add video"}
                  <input
                    id={`${id}-video`}
                    type="file"
                    accept={VIDEO_TYPES.join(",")}
                    disabled={saving}
                    aria-describedby={errors.video ? `${id}-video-error` : `${id}-video-hint`}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) chooseVideo(file);
                    }}
                  />
                </label>
                {video && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setVideo(null);
                      setErrors((es) => ({ ...es, video: "" }));
                    }}
                    className={`h-10 rounded-md px-3 text-[15px] font-semibold text-graphite hover:bg-paper hover:text-ink ${focus}`}
                  >
                    Remove video
                  </button>
                )}
              </div>
              {video?.file && !video.uploadId && (
                <p role="status" className="mt-3 rounded-md border border-orange/40 bg-orange/10 px-3 py-2 text-[14px] font-semibold text-[#b34700]">
                  Save changes to apply the new video.
                </p>
              )}
              {fieldError("video")}
            </div>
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

          {/* Custom sizes */}
          <CustomSizeFields id={id} value={customSize} onChange={(patch) => setCustomSize((d) => ({ ...d, ...patch }))} errors={errors} price={priceNumber} />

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
            <button type="submit" disabled={saving || fitting} className={`${primaryButton} w-full disabled:opacity-50`}>
              {saving
                ? uploader.isUploading
                  ? `Uploading photos… ${Math.round(uploader.progress)}%`
                  : "Saving…"
                : isNew
                  ? status === "published"
                    ? "Add and put live"
                    : "Save as draft"
                  : "Save changes"}
            </button>
            {!isNew &&
              (confirmDelete ? (
                <div className="rounded-md bg-white p-4 text-[15px] ring-1 ring-[#c8102e]/40">
                  <p className="font-semibold">Delete {name}?</p>
                  <p className="mt-1 text-graphite">Customers won&rsquo;t be able to find or order it. Past orders keep their details.</p>
                  <div className="mt-3 flex gap-3">
                    <button type="button" disabled={remove.isPending} onClick={deleteProduct} className={`rounded-full bg-[#c8102e] px-4 py-2 font-semibold text-white disabled:opacity-50 ${focus}`}>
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
