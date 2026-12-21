"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { CartLine } from "@/types/cart";
import type { ReadyItem, ReadyItemViewProps } from "@/types/site";
import { setBuyNow } from "@/utils/buyNow";
import { addToCart } from "@/utils/cart";
import { formatCedi, pluralise } from "@/utils/format";
import { hasSizePrices, isSoldOut, sizePrice } from "@/utils/readyItems";
import { focus } from "@/utils/ui";

const picked = "has-checked:border-cyan-ink has-checked:bg-cyan/10 has-checked:shadow-[inset_0_0_0_1px_var(--color-cyan-ink)]";

/* The page of one ready-made product. Items are read from the admin's saved content, so it
   waits for the browser to load them rather than flashing "not found" for new items. */
export default function ReadyItemView({ slug }: ReadyItemViewProps) {
  const content = useLoadedSiteContent();
  if (!content) return <ReadyItemSkeleton />;
  const item = content.readyItems.find((i) => i.slug === slug && i.active);
  if (!item)
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="font-display text-[28px] font-bold">This product isn&apos;t available</h1>
        <p className="mt-2 text-[17px] text-graphite">It may have sold out or been taken down.</p>
        <Link href="/ready-made" className={`mt-6 inline-flex rounded-full bg-ink px-7 py-3.5 text-[16px] font-semibold text-white ${focus}`}>
          See all ready-made products
        </Link>
      </div>
    );
  return <ReadyItemDetails key={item.id} item={item} />;
}

export function ReadyItemSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product" className="mx-auto grid max-w-360 gap-10 px-5 pt-16 pb-24 lg:grid-cols-2 lg:px-10">
      <div className="aspect-square animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
      <div>
        <div className="h-10 w-3/4 rounded-md bg-paper" />
        <div className="mt-6 h-4 w-full rounded bg-paper" />
        <div className="mt-10 h-24 rounded-md bg-paper" />
      </div>
    </div>
  );
}

function ReadyItemDetails({ item }: { item: ReadyItem }) {
  const id = useId();
  const router = useRouter();
  const [photo, setPhoto] = useState(0);
  const [size, setSize] = useState("");
  const [sizeMissing, setSizeMissing] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState<string | null>(null);

  const soldOut = isSoldOut(item);
  const qty = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;
  const chosenSize = item.sizes.find((s) => s.id === size);
  const onSale = item.was !== undefined && item.was > item.price;
  const unitPrice = sizePrice(item, chosenSize);
  const showFrom = !chosenSize && hasSizePrices(item);
  /* long lists of sizes become a dropdown, like the banner sizes */
  const asList = item.sizes.length > 8;
  const pick = (sizeId: string) => {
    setSize(sizeId);
    setSizeMissing(false);
    setAdded(null);
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (soldOut) return;
    if (item.sizes.length > 0 && !chosenSize) {
      setSizeMissing(true);
      const field = document.getElementById(`${id}-sizes`);
      field?.scrollIntoView({ block: "center", behavior: "smooth" });
      field?.querySelector<HTMLElement>("select, input:not(:disabled)")?.focus({ preventScroll: true });
      return;
    }
    const line: CartLine = {
      id: [item.id, chosenSize?.id ?? "one-size"].join(":"),
      productId: item.id,
      href: `/ready-made/${item.slug}`,
      name: item.name,
      art: item.art,
      color: item.color,
      image: item.images[0],
      options: chosenSize ? [{ label: "Size", value: chosenSize.label }] : [],
      quantity: qty,
      basePrice: unitPrice,
      tiers: [{ qty: 1, discount: 0 }],
      unitLabel: "item",
      minQuantity: 1,
    };
    if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "buy") {
      setBuyNow(line);
      router.push("/checkout?buy=now");
      return;
    }
    addToCart(line);
    setAdded(`Added ${pluralise(qty, "item")} to your cart.`);
  };

  return (
    <div className="mx-auto max-w-360 px-5 pt-8 pb-24 lg:px-10 lg:pt-12">
      <nav aria-label="Breadcrumb" className="mb-8 text-[15px] text-graphite">
        <Link href="/ready-made" className={`rounded-sm hover:text-ink hover:underline ${focus}`}>
          Ready-made
        </Link>
        <span aria-hidden> / </span>
        <span className="text-ink">{item.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
        {/* Photos */}
        <div className="lg:sticky lg:top-40 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-md bg-paper">
            {item.images.length ? (
              // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
              <img src={item.images[photo] ?? item.images[0]} alt={item.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full p-[10%]">
                <ProductArt kind={item.art} color={item.color} />
              </div>
            )}
          </div>
          {item.images.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {item.images.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Photo ${i + 1}`}
                  aria-pressed={photo === i}
                  onClick={() => setPhoto(i)}
                  className={`size-20 overflow-hidden rounded-md ring-2 transition-colors ${photo === i ? "ring-ink" : "ring-transparent hover:ring-line"} ${focus}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <form onSubmit={onSubmit} aria-labelledby={`${id}-title`}>
          {item.tag && <p className="mb-2 text-[15px] font-semibold text-cyan-ink">{item.tag}</p>}
          <h1 id={`${id}-title`} className="font-display text-[clamp(1.8rem,3vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance">
            {item.name}
          </h1>
          <p className="mt-5 text-[clamp(1.3rem,2vw,1.6rem)] font-semibold tracking-[-0.01em]">
            {onSale && (
              <>
                <span className="sr-only">Was </span>
                <s className="text-[0.8em] font-normal text-graphite">{formatCedi(item.was!)}</s> <span className="sr-only">now </span>
              </>
            )}
            {showFrom && <span className="text-[0.75em] font-normal text-graphite">From </span>}
            {formatCedi(unitPrice)}
          </p>
          {soldOut ? (
            <div className="mt-4 rounded-md border-2 border-[#c8102e]/40 bg-[#c8102e]/4 px-4 py-3">
              <p className="text-[17px] font-bold text-[#c8102e]">Sold out</p>
              <p className="mt-0.5 text-[16px] text-ink/80">This product is sold out at the moment, so it can&apos;t be bought. Please check back soon.</p>
            </div>
          ) : (
            item.stockNote && <p className="mt-2 text-[16px] font-semibold text-orange">{item.stockNote}</p>
          )}
          {item.description && <p className="mt-6 max-w-[60ch] whitespace-pre-line text-[17px] leading-relaxed text-ink/80">{item.description}</p>}

          {!soldOut && (
            <div className="mt-10 flex flex-col gap-9 border-t border-line pt-8">
              {item.sizes.length > 0 && (
                <fieldset id={`${id}-sizes`} aria-describedby={sizeMissing ? `${id}-size-error` : undefined}>
                  <legend className="mb-1 text-[17px] font-semibold">
                    Size <span className="font-normal text-graphite">(please choose one)</span>
                  </legend>
                  {item.sizes.some((s) => s.soldOut) && (
                    <p className="mb-3 text-[15px] text-graphite">Sizes marked &ldquo;Sold out&rdquo; can&apos;t be chosen right now.</p>
                  )}
                  {asList ? (
                    <div className="relative mt-2 max-w-md">
                      <label htmlFor={`${id}-size-list`} className="sr-only">
                        Size
                      </label>
                      <select
                        id={`${id}-size-list`}
                        value={size}
                        onChange={(e) => pick(e.target.value)}
                        aria-invalid={sizeMissing || undefined}
                        className="h-13 w-full appearance-none rounded-md border border-line bg-white pr-11 pl-4 text-[17px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]"
                      >
                        <option value="" disabled>
                          Select a size…
                        </option>
                        {item.sizes.map((s) => (
                          <option key={s.id} value={s.id} disabled={s.soldOut}>
                            {s.label}
                            {s.priceDelta ? `  +${formatCedi(s.priceDelta)}` : ""}
                            {s.soldOut ? " (sold out)" : ""}
                          </option>
                        ))}
                      </select>
                      <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-graphite">
                        ▾
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-3">
                      {item.sizes.map((s) => (
                        <label
                          key={s.id}
                          className={`relative flex min-h-13 min-w-16 flex-col items-center justify-center rounded-md border px-4 py-2 text-center text-[16px] font-semibold transition-colors ${picked} ${
                            s.soldOut ? "cursor-not-allowed border-dashed border-line bg-paper text-graphite" : "cursor-pointer border-line bg-white hover:border-ink/40"
                          } has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan`}
                        >
                          <input type="radio" name={`${id}-size`} value={s.id} checked={size === s.id} disabled={s.soldOut} onChange={() => pick(s.id)} className="sr-only" />
                          {s.label}
                          {s.soldOut ? (
                            <span className="text-[13px] font-semibold text-[#c8102e]">Sold out</span>
                          ) : (
                            !!s.priceDelta && <span className="text-[13px] font-normal text-graphite">+{formatCedi(s.priceDelta)}</span>
                          )}
                        </label>
                      ))}
                    </div>
                  )}
                  {sizeMissing && (
                    <p id={`${id}-size-error`} role="alert" className="mt-2 text-[15px] font-semibold text-[#c8102e]">
                      Please choose a size.
                    </p>
                  )}
                </fieldset>
              )}

              <div>
                <label htmlFor={`${id}-qty`} className="mb-3 block text-[17px] font-semibold">
                  Quantity
                </label>
                <input
                  id={`${id}-qty`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.valueAsNumber);
                    setAdded(null);
                  }}
                  className="h-13 w-32 rounded-md border border-line px-4 text-[17px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                />
              </div>

              <div className="rounded-md border border-line p-6">
                <p className="text-[15px] text-graphite">
                  {pluralise(qty, "item")}
                  {chosenSize && `, size ${chosenSize.label}`}
                </p>
                <p className="mt-1 font-display text-[1.9rem] font-semibold tracking-[-0.02em]">{showFrom && <span className="text-[0.6em] font-normal text-graphite">From </span>}
                  {formatCedi(Math.round(unitPrice * qty * 100) / 100)}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="submit"
                    value="buy"
                    className="flex h-13 items-center justify-center rounded-full bg-orange text-[17px] font-semibold text-white transition-colors hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink"
                  >
                    Buy now
                  </button>
                  <button
                    type="submit"
                    value="cart"
                    className="flex h-13 items-center justify-center rounded-full border-2 border-ink bg-white text-[17px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan"
                  >
                    Add to cart
                  </button>
                </div>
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
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
