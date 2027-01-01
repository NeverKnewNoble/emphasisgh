"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useState } from "react";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import PaymentIcons from "@/components/ui/PaymentIcons";
import ProductPicture from "@/components/products/ProductPicture";
import DesignUpload from "./DesignUpload";
import OptionField from "./OptionField";
import SizeField from "./SizeField";
import SizeQuantityGrid, { sizeQuantityTotal } from "./SizeQuantityGrid";
import { StickerPreview } from "./StickerVisuals";
import type { GalleryView } from "@/types/art";
import type { CartLine } from "@/types/cart";
import type { PickedFile, PresetFromUrlProps, ProductConfiguratorProps, Selection } from "@/types/product";
import { useAddToCart } from "@/hooks/useAddToCart";
import { setBuyNow } from "@/utils/buyNow";
import { formatCedi, pluralise } from "@/utils/format";
import {
  basePrice,
  customSizeOf,
  defaultSelection,
  extraText,
  isCustomValue,
  lineKey,
  lineOptions,
  missingOptions,
  mixGroupOf,
  parseSizeMix,
  parseCustomSize,
  priceEach,
  selectedColour,
  sizeGroupOf,
  sizeKey,
  sizeMixValue,
  sizeNumber,
  tierFor,
} from "@/utils/pricing";

/* Gallery views of the one product drawing, used until the product has photos: on different backgrounds and a close-up */
const VIEWS = [
  { tone: "bg-paper", zoom: 1, label: "Product" },
  { tone: "bg-cyan", zoom: 1, label: "On brand blue" },
  { tone: "bg-ink", zoom: 1, label: "On black" },
  { tone: "bg-paper", zoom: 1.8, label: "Close-up of the print" },
];

/* Sticker items whose shape is fixed rather than chosen */
const FIXED_SHAPES: Record<string, string> = { "die-cut": "die-cut", "round-stickers": "circle" };

/* the sticker preview reads sizes in cm */
const TO_CM = { ft: 30.48, in: 2.54, cm: 1 };

/* Applies choices named in the URL once, e.g. ?type=foil opens business cards with Gold foil selected.
   It reads the URL in its own Suspense boundary so the rest of the page still prerenders. */
function PresetFromUrl({ product, onPreset }: PresetFromUrlProps) {
  const params = useSearchParams();
  useEffect(() => {
    const preset: Selection = {};
    /* clothing sizes may also come as a split, e.g. ?size=mix:s=3,m=56 from the cart's "Change sizes" */
    const mixGroup = mixGroupOf(product);
    for (const g of product.options) {
      const wanted = params.get(g.id);
      if (!wanted) continue;
      if (g.choices.some((c) => c.id === wanted) || (g.id === mixGroup?.id && parseSizeMix(wanted, g))) preset[g.id] = wanted;
    }
    const qty = Number(params.get("qty"));
    if (Object.keys(preset).length > 0) onPreset(preset, Number.isInteger(qty) && qty > 0 ? qty : undefined, params.get("replace") ?? undefined);
    // only on arrival: later changes are the shopper's own choices
  }, [params]);
  return null;
}

export default function ProductConfigurator({ product, delivery }: ProductConfiguratorProps) {
  const id = useId();
  const minQty = product.tiers[0].qty;
  const [view, setView] = useState(0);
  /* clothing sizes are typed as counts ("Size and quantity"), so no size starts chosen */
  const mixGroup = mixGroupOf(product);
  const [selection, setSelection] = useState<Selection>(() => ({
    ...defaultSelection(product),
    ...(mixGroup ? { [mixGroup.id]: "" } : {}),
  }));
  const [quantity, setQuantity] = useState(minQty);
  const [customQty, setCustomQty] = useState(false);
  const [guide, setGuide] = useState(false);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  /* the cart line being changed, when the shopper came from the cart's "Change sizes" */
  const [replaceId, setReplaceId] = useState<string | null>(null);
  /* set when the shopper tried to buy with an unfinished custom size */
  const [sizeChecked, setSizeChecked] = useState(false);
  /* "Size and quantity" (clothing): how many of each size, and why it can't be ordered yet */
  const [sizeCounts, setSizeCounts] = useState<Record<string, number>>({});
  const [countsProblem, setCountsProblem] = useState<string | null>(null);
  const router = useRouter();
  const cart = useAddToCart();
  const isSticker = product.categorySlug === "stickers";
  /* products that take a typed size show the size option with a "Standard sizes | Custom size" switch */
  const cs = product.customSize;
  const sizeGroup = cs ? sizeGroupOf(product) : undefined;
  const sizeId = sizeKey(product);

  const typedQty = Math.max(minQty, Number.isFinite(quantity) ? Math.floor(quantity) : minQty);
  /* clothing: the quantity is the total of the size boxes, e.g. S 3 + M 56 + L 4 = 63 */
  const qty = mixGroup ? sizeQuantityTotal(sizeCounts) : typedQty;
  /* two or more sizes filled: the line is a split of sizes */
  const mixing = !!mixGroup && Object.values(sizeCounts).filter((n) => n > 0).length > 1;
  const each = priceEach(product, selection, qty);
  const total = Math.round(each * qty * 100) / 100;
  const tier = tierFor(product.tiers, qty);
  const nextTier = product.tiers.find((t) => t.qty > qty);
  /* clothing with nothing typed yet: prices show as "from" and the total waits */
  const noCounts = !!mixGroup && qty === 0;
  const colour = selectedColour(product, selection);
  const lowest = priceEach(product, selection, product.tiers[product.tiers.length - 1].qty);
  /* required choices still empty: prices shown are "from" the cheapest */
  const unchosen = missingOptions(product, selection).filter((g) => g.id !== mixGroup?.id);
  const fromPrice = unchosen.length > 0 || noCounts;

  /* Stickers show a picture of the sticker itself, in the chosen shape, size and material */
  const labelOf = (groupId: string) => product.options.find((g) => g.id === groupId)?.choices.find((c) => c.id === selection[groupId])?.label;
  const shape = isSticker ? (selection.shape ?? FIXED_SHAPES[product.slug]) : undefined;
  /* a typed size shows its long side, as the size choices' labels do (e.g. "7.5cm") */
  const typedSize = parseCustomSize(selection[sizeId], cs);
  const previewSize = typedSize && cs ? `${sizeNumber(Math.max(typedSize.w, typedSize.h) * TO_CM[cs.unit])}cm` : labelOf("size");
  const preview = shape ? (
    <StickerPreview shape={shape} size={previewSize ?? ""} material={selection.material ?? "white-vinyl"} />
  ) : null;
  /* the preview leads the gallery; the uploaded photos follow, or the product drawings without any, then the video */
  const photos = product.images ?? [];
  const views: GalleryView[] = [
    ...(preview ? [{ tone: "bg-paper", zoom: 1, label: "Your sticker" }] : []),
    ...(photos.length > 0
      ? photos.map((photo, i) => ({ tone: "bg-paper", zoom: 1, label: `Photo ${i + 1} of ${photos.length}`, photo }))
      : VIEWS),
    ...(product.video ? [{ tone: "bg-ink", zoom: 1, label: "Video", video: product.video }] : []),
  ];
  /* the list can get shorter when photos are removed in the admin */
  const current = views[view] ?? views[0];
  const isPreview = (i: number) => preview !== null && i === 0;

  const choose = (groupId: string, choiceId: string) => {
    setSelection((s) => ({ ...s, [groupId]: choiceId }));
    /* show the sticker change straight away */
    if (preview && ["shape", "size", "material"].includes(groupId)) setView(0);
  };

  /* The size boxes decide the size choice: none filled = no size, one = that size, two or more = a split */
  const setCounts = (counts: Record<string, number>) => {
    if (!mixGroup) return;
    setSizeCounts(counts);
    setCountsProblem(null);
    setProblem(null);
    const filled = mixGroup.choices.filter((c) => counts[c.id] > 0);
    const value = filled.length === 0 ? "" : filled.length === 1 ? filled[0].id : sizeMixValue(mixGroup, counts);
    setSelection((s) => ({ ...s, [mixGroup.id]: value }));
  };

  /* choices from the URL; a clothing size fills its box (with ?qty= or the smallest order) */
  const applyPreset = (preset: Selection, presetQty?: number, replace?: string) => {
    if (replace) setReplaceId(replace);
    const rest = { ...preset };
    if (mixGroup && preset[mixGroup.id]) {
      const wanted = preset[mixGroup.id];
      delete rest[mixGroup.id];
      const mix = parseSizeMix(wanted, mixGroup);
      setCounts(mix ? Object.fromEntries(mix.map((e) => [e.id, e.count])) : { [wanted]: presetQty ?? minQty });
    } else if (presetQty) {
      setQuantity(presetQty);
    }
    setSelection((s) => ({ ...s, ...rest }));
  };

  const gridId = `${id}-sizes`;
  /* shown under the size boxes: the last failed check, or how far below the smallest order */
  const countsError =
    countsProblem ?? (mixGroup && qty > 0 && qty < minQty ? `Add ${pluralise(minQty - qty, product.unitLabel)} more to reach the minimum.` : undefined);

  /* both buttons submit the form: "Order now" goes straight to checkout with this item alone,
     "Add to cart" keeps the shopper on the page to add more */
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const buyNow = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "buy";
    setProblem(null);
    /* clothing: the size boxes must add up to at least the smallest order */
    if (mixGroup && qty < minQty) {
      setCountsProblem(
        qty === 0
          ? "Enter how many you want in at least one size."
          : `The smallest order is ${pluralise(minQty, product.unitLabel)}. Your sizes add up to ${qty.toLocaleString("en-GH")}.`,
      );
      document.getElementById(`${gridId}-first`)?.focus();
      return;
    }
    /* a custom size must be in range before anything else */
    if (cs && isCustomValue(selection[sizeId]) && !customSizeOf(product, selection)) {
      setSizeChecked(true);
      document.querySelector<HTMLInputElement>('input[name="custom-width"]')?.focus();
      return;
    }
    /* the browser stops the form while a required dropdown is empty; this covers browsers that don't */
    const missing = missingOptions(product, selection);
    if (missing.length > 0) {
      document.querySelector<HTMLSelectElement>(`select[name="option-${missing[0].id}"]`)?.reportValidity();
      return;
    }
    /* design files go on the line by their upload id, so they must have finished uploading */
    if (files.some((f) => f.uploadError)) {
      setProblem("A design file didn't upload. Try it again or remove it.");
      return;
    }
    if (files.some((f) => !f.uploadId)) {
      setProblem("Your design files are still uploading. Please wait a moment.");
      return;
    }
    const line: CartLine = {
      id: lineKey(product, selection),
      productId: product.id,
      href: `/shop/${product.categorySlug}/${product.slug}`,
      name: product.name,
      art: product.art,
      color: colour,
      image: photos[0],
      options: lineOptions(product, selection),
      quantity: qty,
      ...(mixing ? { sizeMix: true } : {}),
      basePrice: basePrice(product, selection),
      tiers: product.tiers,
      unitLabel: product.unitLabel,
      minQuantity: minQty,
      files: files.map(({ file }) => ({ name: file.name, type: file.type, size: file.size })),
      kind: "product",
      selection,
      fileIds: files.flatMap((f) => (f.uploadId ? [f.uploadId] : [])),
    };
    if (buyNow) {
      setBuyNow(line);
      router.push("/checkout?buy=now");
      return;
    }
    /* the toast says "Added to cart" (with "View cart") or why it couldn't be added */
    if (await cart.add(line, replaceId ?? undefined)) setReplaceId(null);
  };

  /* "Show pricing guide" and its table: under the quantity, or under the size boxes for clothing */
  const guideButton = product.tiers.length > 1 && (
    <button
      type="button"
      aria-expanded={guide}
      aria-controls={`${id}-guide`}
      onClick={() => setGuide((g) => !g)}
      className="rounded-sm text-[15px] font-semibold underline underline-offset-4 hover:text-cyan-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
    >
      {guide ? "Hide pricing guide" : "Show pricing guide"}
    </button>
  );
  const guideTable = guide && (
    <table id={`${id}-guide`} className="mt-4 w-full overflow-hidden rounded-md text-left text-[14px] ring-1 ring-line">
      <caption className="sr-only">Price per {product.unitLabel} by quantity, with your current options</caption>
      <thead className="bg-paper text-graphite">
        <tr>
          <th scope="col" className="px-4 py-2.5 font-semibold">Quantity</th>
          <th scope="col" className="px-4 py-2.5 font-semibold">Each</th>
          <th scope="col" className="px-4 py-2.5 font-semibold">You save</th>
        </tr>
      </thead>
      <tbody>
        {product.tiers.map((t) => (
          <tr key={t.qty} className={`border-t border-line ${tier.qty === t.qty ? "bg-cyan/10 font-semibold" : ""}`}>
            <td className="px-4 py-2.5">{t.qty.toLocaleString("en-GH")}+</td>
            <td className="px-4 py-2.5">{formatCedi(priceEach(product, selection, t.qty))}</td>
            <td className="px-4 py-2.5">{t.discount > 0 ? `${Math.round(t.discount * 100)}%` : "–"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
      {/* Gallery */}
      <div className="lg:sticky lg:top-40 lg:self-start">
        <div className={`relative aspect-square overflow-hidden rounded-md ${current.tone}`}>
          {isPreview(view) ? (
            <div className="h-full w-full p-[4%]">{preview}</div>
          ) : current.video ? (
            <video src={current.video} controls playsInline preload="metadata" aria-label={`Video of ${product.name}`} className="h-full w-full object-contain" />
          ) : (
            <div
              className="h-full w-full transition-transform duration-300 motion-reduce:transition-none"
              style={{ transform: `scale(${current.zoom})` }}
            >
              <ProductPicture
                src={current.photo}
                alt={product.name}
                kind={product.art}
                color={colour}
                sizes="(min-width: 1024px) 50vw, 100vw"
                whole
                eager
              />
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {current.label}
          </p>
          {views.length > 1 && (
            <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between">
              {[-1, 1].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  aria-label={dir < 0 ? "Previous view" : "Next view"}
                  onClick={() => setView((v) => (v + dir + views.length) % views.length)}
                  className="grid size-11 place-items-center rounded-full border border-line bg-white text-ink shadow-[0_8px_24px_-12px_rgba(17,17,17,0.35)] transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d={dir < 0 ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>
        {views.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {views.map((v, i) => (
              <button
                key={v.label}
                type="button"
                aria-label={v.label}
                aria-pressed={view === i}
                onClick={() => setView(i)}
                className={`aspect-square w-[calc((100%-3rem)/5)] max-w-20 overflow-hidden rounded-md border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan ${v.tone} ${
                  view === i ? "border-ink" : "border-transparent hover:border-line"
                }`}
              >
                {isPreview(i) ? (
                  <div className="h-full w-full p-[4%]">{preview}</div>
                ) : v.video ? (
                  <span className="grid h-full w-full place-items-center text-[13px] font-semibold text-white">Video</span>
                ) : (
                  <div className="h-full w-full" style={{ transform: `scale(${v.zoom})` }}>
                    <ProductPicture src={v.photo} kind={product.art} color={colour} sizes="5rem" artPadding="p-[12%]" />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details and options */}
      <form onSubmit={onSubmit} aria-labelledby={`${id}-title`}>
        <Suspense fallback={null}>
          <PresetFromUrl product={product} onPreset={applyPreset} />
        </Suspense>
        <h1 id={`${id}-title`} className="font-display text-[clamp(1.53rem,2.55vw,2.21rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance">
          {product.name}
        </h1>

        {product.badges.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {product.badges.map((b, i) => (
              <li
                key={b}
                className={`rounded-full px-3 py-1 text-[13px] font-semibold ${i === 0 ? "bg-ink text-white" : "bg-cyan/15 text-cyan-ink"}`}
              >
                {b}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 max-w-[60ch] text-[16px] leading-relaxed text-ink/80">{product.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a href="#details" className="text-[15px] font-semibold underline underline-offset-4 hover:text-cyan-ink">
            See details
          </a>
          <FavouriteButton
            variant="full"
            item={{
              id: `${product.categorySlug}/${product.slug}`,
              href: `/shop/${product.categorySlug}/${product.slug}`,
              name: product.name,
              categoryName: product.categoryName,
              art: product.art,
              color: product.color,
              image: photos[0],
              price: product.unitPrice,
            }}
          />
        </div>

        <div className="mt-8 border-t border-line pt-8">
          <p className="text-[clamp(1.1rem,1.7vw,1.36rem)] font-semibold tracking-[-0.01em]">
            {fromPrice && <span className="text-[16px] font-normal text-graphite">From </span>}
            {formatCedi(basePrice(product, selection))} <span className="text-[16px] font-normal text-graphite">per {product.unitLabel}</span>
          </p>
          {unchosen.length > 0 && (
            <p className="mt-1.5 text-[14px] text-graphite">Choose a {unchosen.map((g) => g.label.toLowerCase()).join(" and ")} to see your price.</p>
          )}
          {product.tiers.length > 1 && (
            <p className="mt-1.5 text-[15px] font-semibold text-cyan-ink">
              As low as {formatCedi(lowest)} each when you order {product.tiers[product.tiers.length - 1].qty}+
            </p>
          )}
        </div>

        <div className="mt-8 rounded-md bg-paper p-5">
          <p className="text-[15px] font-semibold">{product.turnaround}</p>
          <ul className="mt-3 flex flex-col gap-2 text-[14px]">
            {delivery.map((d) => (
              <li key={d.label} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  <span className="font-semibold">{d.label}</span> <span className="text-graphite">{d.timing}</span>
                </span>
                <span className="font-semibold">{d.price}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex flex-col gap-9">
          {/* clothing takes its quantity from the "Size and quantity" boxes instead */}
          {!mixGroup && (
            <div>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <label htmlFor={`${id}-qty-pick`} className="text-[16px] font-semibold">
                  Quantity
                </label>
                {guideButton}
              </div>
              <div className="relative">
                <select
                  id={`${id}-qty-pick`}
                  value={customQty || !product.tiers.some((t) => t.qty === qty) ? "custom" : String(qty)}
                  onChange={(e) => {
                    if (e.target.value === "custom") {
                      setCustomQty(true);
                      return;
                    }
                    setCustomQty(false);
                    setQuantity(Number(e.target.value));
                  }}
                  className="h-14 w-full cursor-pointer appearance-none rounded-md border border-line bg-white pr-12 pl-4 text-[16px] outline-none transition-colors hover:border-ink/40 focus:border-cyan-ink focus:ring-2 focus:ring-cyan/30"
                >
                  {product.tiers.map((t) => (
                    <option key={t.qty} value={t.qty}>
                      {t.qty.toLocaleString("en-GH")}
                      {t.discount > 0 ? ` (save ${Math.round(t.discount * 100)}%)` : ""}
                    </option>
                  ))}
                  <option value="custom">Another amount…</option>
                </select>
                <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
              {(customQty || !product.tiers.some((t) => t.qty === qty)) && (
                <>
                  <label htmlFor={`${id}-qty`} className="mt-4 block text-[14px] text-graphite">
                    How many {product.unitLabel}s?
                  </label>
                  <input
                    id={`${id}-qty`}
                    type="number"
                    inputMode="numeric"
                    min={minQty}
                    step={1}
                    value={quantity}
                    onChange={(e) => {
                      setQuantity(e.target.valueAsNumber);
                    }}
                    className="mt-2 h-12 w-40 rounded-md border border-line px-4 text-[15px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                  />
                </>
              )}
              <p className="mt-2 text-[14px] text-graphite">Minimum: {minQty.toLocaleString("en-GH")}</p>
              {guideTable}
            </div>
          )}

          {product.options.map((g) =>
            g.id === mixGroup?.id ? (
              <div key={g.id}>
                <SizeQuantityGrid
                  id={gridId}
                  sizes={g.choices.map((c) => ({ id: c.id, label: c.label, note: extraText(c) ?? undefined }))}
                  values={sizeCounts}
                  onChange={setCounts}
                  unit={pluralise(2, product.unitLabel).replace(/^\S+ /, "")}
                  label="Size and quantity"
                  error={countsError}
                />
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[14px] text-graphite">Minimum: {minQty.toLocaleString("en-GH")}</p>
                  {guideButton}
                </div>
                {guideTable}
              </div>
            ) : g.id === sizeGroup?.id ? (
              <SizeField
                key={g.id}
                product={product}
                group={g}
                value={selection[g.id]}
                onChange={(v) => choose(g.id, v)}
                selection={selection}
                checked={sizeChecked}
              />
            ) : (
              <OptionField key={g.id} group={g} value={selection[g.id]} onChange={(c) => choose(g.id, c)} selection={selection} />
            ),
          )}
          {/* one standard size, but shoppers may type their own */}
          {cs && !sizeGroup && (
            <SizeField product={product} value={selection[sizeId]} onChange={(v) => choose(sizeId, v)} selection={selection} checked={sizeChecked} />
          )}

          <DesignUpload
            files={files}
            onChange={(f) => {
              setFiles(f);
              setProblem(null);
            }}
            title={isSticker ? "Upload what goes on your stickers" : "Upload your design (optional)"}
            hint={
              isSticker
                ? "Send a logo, photo, drawing or short video of what you want. Add as many as you like and we will set up each sticker and send you a proof."
                : "Already have artwork, a logo or photos? Add them here. Videos are welcome too if they explain what you want. We check every file before printing."
            }
          />

        </div>

        {/* Total and add to cart */}
        <div className="mt-10 rounded-md border border-line p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[14px] text-graphite">
                {noCounts ? `Enter quantities to see your total. From ${formatCedi(each)} each` : `${pluralise(qty, product.unitLabel)} at ${formatCedi(each)} each`}
                {tier.discount > 0 && <span className="font-semibold text-cyan-ink"> (save {Math.round(tier.discount * 100)}%)</span>}
              </p>
              <p className="mt-1 font-display text-[1.9rem] font-semibold tracking-[-0.02em]">
                {unchosen.length > 0 && !noCounts && <span className="text-[16px] font-normal text-graphite">From </span>}
                {formatCedi(total)}
              </p>
            </div>
            {nextTier && nextTier.discount > 0 && !noCounts && (
              <p className="max-w-[22ch] text-right text-[13px] text-graphite">
                Order {nextTier.qty.toLocaleString("en-GH")}+ to save {Math.round(nextTier.discount * 100)}%
              </p>
            )}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="submit"
              value="buy"
              className="flex h-13 items-center justify-center gap-2 rounded-full bg-orange text-[16px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
            >
              Order now
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button
              type="submit"
              value="cart"
              disabled={cart.isAdding}
              className="flex h-13 items-center justify-center gap-2 rounded-full border-2 border-ink bg-white text-[16px] font-semibold text-ink transition-[background-color,color,translate] hover:-translate-y-0.5 hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan motion-reduce:hover:translate-y-0"
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8h12l-1 12H7L6 8Z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              Add to cart
            </button>
          </div>
          <p className="mt-3 text-center text-[14px] text-graphite">Order just this item now, or add it to your cart and keep shopping.</p>
          <PaymentIcons variant="light" showSecureNote className="mt-4 items-center [&_ul]:justify-center" />
          {problem && (
            <p role="alert" className="mt-4 text-[14px] font-semibold text-[#c8102e]">
              {problem}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
