"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useState } from "react";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import ProductArt from "@/components/products/ProductArt";
import DesignUpload from "./DesignUpload";
import type { CartLine } from "@/types/cart";
import type { OptionFieldProps, PickedFile, ProductConfiguratorProps, Selection } from "@/types/product";
import { setBuyNow } from "@/utils/buyNow";
import { addToCart } from "@/utils/cart";
import { formatCedi, pluralise } from "@/utils/format";
import { basePrice, defaultSelection, priceEach, selectedColour, tierFor } from "@/utils/pricing";

/* Gallery views of the one product drawing: on different backgrounds and a close-up */
const VIEWS = [
  { tone: "bg-paper", zoom: 1, label: "Product" },
  { tone: "bg-cyan", zoom: 1, label: "On brand blue" },
  { tone: "bg-ink", zoom: 1, label: "On black" },
  { tone: "bg-paper", zoom: 1.8, label: "Close-up of the print" },
];

const focusWithin = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan";

function OptionField({ group, value, onChange }: OptionFieldProps) {
  const chosen = group.choices.find((c) => c.id === value);
  const name = `option-${group.id}`;

  return (
    <fieldset>
      <legend className="mb-3 text-[17px] font-semibold">
        {group.label}
        {group.display === "swatch" && chosen && <span className="ml-2 font-normal text-graphite">{chosen.label}</span>}
      </legend>

      {group.display === "swatch" && (
        <div className="flex flex-wrap gap-2.5">
          {group.choices.map((c) => (
            <label
              key={c.id}
              title={c.label}
              className={`grid size-10 cursor-pointer place-items-center rounded-full border-2 border-transparent transition-colors hover:border-line has-checked:border-ink ${focusWithin}`}
            >
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              <span className="sr-only">{c.label}</span>
              <span aria-hidden className="size-7 rounded-full ring-1 ring-black/15" style={{ background: c.hex }} />
            </label>
          ))}
        </div>
      )}

      {group.display === "pill" && (
        <div className="flex flex-wrap gap-2.5">
          {group.choices.map((c) => (
            <label
              key={c.id}
              className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-line px-4 text-[16px] transition-colors hover:border-ink/40 has-checked:border-ink has-checked:bg-ink has-checked:text-white ${focusWithin}`}
            >
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              {c.label}
              {c.priceDelta ? <span className="text-[14px] opacity-70">+{formatCedi(c.priceDelta)}</span> : null}
            </label>
          ))}
        </div>
      )}

      {group.display === "card" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {group.choices.map((c) => (
            <label
              key={c.id}
              className={`relative flex cursor-pointer flex-col rounded-md border border-line p-4 transition-colors hover:border-ink/40 has-checked:border-ink has-checked:bg-paper has-checked:shadow-[inset_0_0_0_1px_var(--color-ink)] ${focusWithin}`}
            >
              <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} className="sr-only" />
              <span className="flex items-baseline justify-between gap-3 text-[16px] font-semibold">
                {c.label}
                {c.priceDelta ? <span className="shrink-0 text-[14px] font-medium text-graphite">+{formatCedi(c.priceDelta)}</span> : null}
              </span>
              {c.detail && <span className="mt-1.5 text-[15px] leading-relaxed text-graphite">{c.detail}</span>}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

/* Applies choices named in the URL once, e.g. ?type=foil opens business cards with Gold foil selected.
   It reads the URL in its own Suspense boundary so the rest of the page still prerenders. */
function PresetFromUrl({ product, onPreset }: { product: ProductConfiguratorProps["product"]; onPreset: (s: Selection) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    const preset: Selection = {};
    for (const g of product.options) {
      const wanted = params.get(g.id);
      if (wanted && g.choices.some((c) => c.id === wanted)) preset[g.id] = wanted;
    }
    if (Object.keys(preset).length > 0) onPreset(preset);
    // only on arrival: later changes are the shopper's own choices
  }, [params]);
  return null;
}

export default function ProductConfigurator({ product, delivery }: ProductConfiguratorProps) {
  const id = useId();
  const minQty = product.tiers[0].qty;
  const [view, setView] = useState(0);
  const [selection, setSelection] = useState<Selection>(() => defaultSelection(product));
  const [quantity, setQuantity] = useState(minQty);
  const [added, setAdded] = useState<string | null>(null);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const router = useRouter();
  const isSticker = product.categorySlug === "stickers";

  const qty = Math.max(minQty, Number.isFinite(quantity) ? Math.floor(quantity) : minQty);
  const each = priceEach(product, selection, qty);
  const total = Math.round(each * qty * 100) / 100;
  const tier = tierFor(product.tiers, qty);
  const nextTier = product.tiers.find((t) => t.qty > qty);
  const colour = selectedColour(product, selection);
  const lowest = priceEach(product, selection, product.tiers[product.tiers.length - 1].qty);

  const choose = (groupId: string, choiceId: string) => {
    setSelection((s) => ({ ...s, [groupId]: choiceId }));
    setAdded(null);
  };

  /* both buttons submit the form: "Buy now" goes straight to checkout with this item alone,
     "Add to cart" keeps the shopper on the page to add more */
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const buyNow = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "buy";
    const options = product.options.map((g) => ({
      label: g.label,
      value: g.choices.find((c) => c.id === selection[g.id])?.label ?? "",
    }));
    const line: CartLine = {
      id: [product.id, ...product.options.map((g) => selection[g.id])].join(":"),
      productId: product.id,
      href: `/shop/${product.categorySlug}/${product.slug}`,
      name: product.name,
      art: product.art,
      color: colour,
      options,
      quantity: qty,
      basePrice: basePrice(product, selection),
      tiers: product.tiers,
      unitLabel: product.unitLabel,
      minQuantity: minQty,
      files: files.map(({ file }) => ({ name: file.name, type: file.type, size: file.size })),
    };
    if (buyNow) {
      setBuyNow(line);
      router.push("/checkout?buy=now");
      return;
    }
    addToCart(line);
    setAdded(`Added ${pluralise(qty, product.unitLabel)} to your cart.`);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
      {/* Gallery */}
      <div className="lg:sticky lg:top-40 lg:self-start">
        <div className={`relative aspect-square overflow-hidden rounded-md ${VIEWS[view].tone}`}>
          <div
            className="h-full w-full p-[10%] transition-transform duration-300 motion-reduce:transition-none"
            style={{ transform: `scale(${VIEWS[view].zoom})` }}
          >
            <ProductArt kind={product.art} color={colour} />
          </div>
          <p className="sr-only" aria-live="polite">
            {VIEWS[view].label}
          </p>
          <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between">
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                type="button"
                aria-label={dir < 0 ? "Previous view" : "Next view"}
                onClick={() => setView((v) => (v + dir + VIEWS.length) % VIEWS.length)}
                className="grid size-11 place-items-center rounded-full border border-line bg-white text-ink shadow-[0_8px_24px_-12px_rgba(17,17,17,0.35)] transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d={dir < 0 ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
                </svg>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 flex gap-3">
          {VIEWS.map((v, i) => (
            <button
              key={v.label}
              type="button"
              aria-label={v.label}
              aria-pressed={view === i}
              onClick={() => setView(i)}
              className={`aspect-square max-w-20 min-w-0 flex-1 overflow-hidden rounded-md border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan ${v.tone} ${
                view === i ? "border-ink" : "border-transparent hover:border-line"
              }`}
            >
              <div className="h-full w-full p-[12%]" style={{ transform: `scale(${v.zoom})` }}>
                <ProductArt kind={product.art} color={colour} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Details and options */}
      <form onSubmit={onSubmit} aria-labelledby={`${id}-title`}>
        <Suspense fallback={null}>
          <PresetFromUrl product={product} onPreset={(preset) => setSelection((s) => ({ ...s, ...preset }))} />
        </Suspense>
        <h1 id={`${id}-title`} className="font-display text-[clamp(1.8rem,3vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-balance">
          {product.name}
        </h1>

        {product.badges.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {product.badges.map((b, i) => (
              <li
                key={b}
                className={`rounded-full px-3 py-1 text-[14px] font-semibold ${i === 0 ? "bg-ink text-white" : "bg-cyan/15 text-cyan-ink"}`}
              >
                {b}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed text-ink/80">{product.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a href="#details" className="text-[16px] font-semibold underline underline-offset-4 hover:text-cyan-ink">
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
              price: product.unitPrice,
            }}
          />
        </div>

        <div className="mt-8 border-t border-line pt-8">
          <p className="text-[clamp(1.3rem,2vw,1.6rem)] font-semibold tracking-[-0.01em]">
            {formatCedi(basePrice(product, selection))} <span className="text-[17px] font-normal text-graphite">per {product.unitLabel}</span>
          </p>
          {product.tiers.length > 1 && (
            <p className="mt-1.5 text-[16px] font-semibold text-cyan-ink">
              As low as {formatCedi(lowest)} each when you order {product.tiers[product.tiers.length - 1].qty}+
            </p>
          )}
        </div>

        <div className="mt-8 rounded-md bg-paper p-5">
          <p className="text-[16px] font-semibold">{product.turnaround}</p>
          <ul className="mt-3 flex flex-col gap-2 text-[15px]">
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
          {product.options.map((g) => (
            <OptionField key={g.id} group={g} value={selection[g.id]} onChange={(c) => choose(g.id, c)} />
          ))}

          <DesignUpload
            files={files}
            onChange={(f) => {
              setFiles(f);
              setAdded(null);
            }}
            title={isSticker ? "Upload what goes on your stickers" : "Upload your design (optional)"}
            hint={
              isSticker
                ? "Send a logo, photo, drawing or short video of what you want. Add as many as you like and we will set up each sticker and send you a proof."
                : "Already have artwork, a logo or photos? Add them here. Videos are welcome too if they explain what you want. We check every file before printing."
            }
          />

          <fieldset>
            <legend className="mb-3 text-[17px] font-semibold">Quantity</legend>
            <div className="flex flex-wrap gap-2.5">
              {product.tiers.map((t) => (
                <button
                  key={t.qty}
                  type="button"
                  aria-pressed={qty === t.qty}
                  onClick={() => {
                    setQuantity(t.qty);
                    setAdded(null);
                  }}
                  className={`flex min-h-12 flex-col items-start justify-center rounded-md border px-4 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan ${
                    qty === t.qty ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40"
                  }`}
                >
                  <span className="text-[16px] font-semibold">{t.qty.toLocaleString("en-GH")}</span>
                  {t.discount > 0 && <span className="text-[13px] opacity-75">Save {Math.round(t.discount * 100)}%</span>}
                </button>
              ))}
            </div>
            <label htmlFor={`${id}-qty`} className="mt-4 block text-[15px] text-graphite">
              Or enter a quantity (minimum {minQty.toLocaleString("en-GH")})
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
                setAdded(null);
              }}
              className="mt-2 h-12 w-40 rounded-md border border-line px-4 text-[16px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
            />
          </fieldset>
        </div>

        {/* Total and add to cart */}
        <div className="mt-10 rounded-md border border-line p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[15px] text-graphite">
                {pluralise(qty, product.unitLabel)} at {formatCedi(each)} each
                {tier.discount > 0 && <span className="font-semibold text-cyan-ink"> (save {Math.round(tier.discount * 100)}%)</span>}
              </p>
              <p className="mt-1 font-display text-[1.9rem] font-semibold tracking-[-0.03em]">{formatCedi(total)}</p>
            </div>
            {nextTier && (
              <p className="max-w-[22ch] text-right text-[14px] text-graphite">
                Order {nextTier.qty.toLocaleString("en-GH")}+ to save {Math.round(nextTier.discount * 100)}%
              </p>
            )}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="submit"
              value="buy"
              className="flex h-13 items-center justify-center gap-2 rounded-full bg-orange text-[17px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
            >
              Buy now
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button
              type="submit"
              value="cart"
              className="flex h-13 items-center justify-center gap-2 rounded-full border-2 border-ink bg-white text-[17px] font-semibold text-ink transition-[background-color,color,translate] hover:-translate-y-0.5 hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan motion-reduce:hover:translate-y-0"
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8h12l-1 12H7L6 8Z" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" />
              </svg>
              Add to cart
            </button>
          </div>
          <p className="mt-3 text-center text-[15px] text-graphite">Buy just this item now, or add it to your cart and keep shopping.</p>
          <p role="status" className="text-[15px] empty:hidden">
            {added && (
              <span className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-cyan/10 px-4 py-3">
                <span className="font-semibold">{added}</span>
                <Link href="/account/cart" className="font-semibold text-cyan-ink underline underline-offset-4">
                  View cart
                </Link>
              </span>
            )}
          </p>
        </div>
      </form>
    </div>
  );
}
