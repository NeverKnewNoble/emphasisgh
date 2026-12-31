"use client";

import PaymentIcons from "@/components/ui/PaymentIcons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ReadyItemUnavailable from "@/components/empty-state/ReadyItemUnavailable";
import ProductArt from "@/components/products/ProductArt";
import SizeQuantityGrid, { sizeQuantityTotal } from "@/components/product/SizeQuantityGrid";
import ReadyItemSkeleton from "@/components/skeleton/shop/ReadyItemSkeleton";
import { useCartActions } from "@/hooks/useCartActions";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { CartLine } from "@/types/cart";
import type { ReadyItemDetailsProps, ReadyItemViewProps } from "@/types/site";
import { setBuyNowLines } from "@/utils/buyNow";
import { lineSummary } from "@/utils/cartToast";
import { formatCedi, pluralise } from "@/utils/format";
import { colorPhoto, hasSizePrices, isSoldOut, readyLineId, sizePrice } from "@/utils/readyItems";
import { notify } from "@/utils/toast";
import { focus } from "@/utils/ui";
import ColorSwatches from "./ColorSwatches";

/* The page of one ready-made product. Items are read from the admin's saved content, so it
   waits for the browser to load them rather than flashing "not found" for new items. */
export default function ReadyItemView({ slug }: ReadyItemViewProps) {
  const content = useLoadedSiteContent();
  if (!content) return <ReadyItemSkeleton />;
  const item = content.readyItems.find((i) => i.slug === slug && i.active);
  if (!item) return <ReadyItemUnavailable />;
  const section = content.readySections.find((s) => s.id === item.sectionId);
  return <ReadyItemDetails key={item.id} item={item} section={section} />;
}

function ReadyItemDetails({ item, section }: ReadyItemDetailsProps) {
  const id = useId();
  const router = useRouter();
  const cart = useCartActions();
  /* -1: the chosen colour's own photo; otherwise an index into item.images */
  const [photo, setPhoto] = useState(0);
  const [colorId, setColorId] = useState("");
  const [colorMissing, setColorMissing] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [sizeMissing, setSizeMissing] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const soldOut = isSoldOut(item);
  const hasSizes = item.sizes.length > 0;
  const colour = item.colors.find((c) => c.id === colorId);
  const qty = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;
  const onSale = item.was !== undefined && item.was > item.price;

  /* each size with a count becomes its own cart line */
  const picked = item.sizes.filter((s) => !s.soldOut && (counts[s.id] ?? 0) > 0);
  const count = hasSizes ? sizeQuantityTotal(Object.fromEntries(picked.map((s) => [s.id, counts[s.id]]))) : qty;
  const total = hasSizes ? picked.reduce((sum, s) => sum + sizePrice(item, s) * counts[s.id], 0) : item.price * qty;
  const showFrom = hasSizes && hasSizePrices(item) && picked.length === 0;
  const onePrice = picked.length === 1 ? sizePrice(item, picked[0]) : item.price;

  const colourImage = colour?.image;
  const mainPhoto = photo === -1 && colourImage ? colourImage : (item.images[photo] ?? item.images[0] ?? colourImage);

  const pickColour = (next: string) => {
    setColorId(next);
    setColorMissing(false);
    if (item.colors.find((c) => c.id === next)?.image) setPhoto(-1);
  };

  const focusField = (fieldId: string) => {
    const field = document.getElementById(fieldId);
    field?.scrollIntoView({ block: "center", behavior: "smooth" });
    field?.querySelector<HTMLElement>("input:not(:disabled)")?.focus({ preventScroll: true });
  };

  const lineFor = (size: (typeof item.sizes)[number] | undefined, quantity: number): CartLine => ({
    id: readyLineId(item.id, size?.id, colour?.id),
    productId: item.id,
    href: `/ready-made/${item.slug}`,
    name: item.name,
    art: item.art,
    color: colour?.hex ?? item.color,
    image: colorPhoto(item, colour),
    options: [...(colour ? [{ label: "Colour", value: colour.name }] : []), ...(size ? [{ label: "Size", value: size.label }] : [])],
    quantity,
    basePrice: sizePrice(item, size),
    tiers: [{ qty: 1, discount: 0 }],
    unitLabel: "item",
    minQuantity: 1,
    kind: "ready",
    ...(size ? { sizeId: size.id } : {}),
    ...(colour ? { colorId: colour.id } : {}),
  });

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (soldOut || adding) return;
    const needColour = item.colors.length > 0 && !colour;
    const needSize = hasSizes && picked.length === 0;
    setColorMissing(needColour);
    setSizeMissing(needSize);
    if (needColour) return focusField(`${id}-colours`);
    if (needSize) return focusField(`${id}-sizes`);

    const lines = hasSizes ? picked.map((s) => lineFor(s, counts[s.id])) : [lineFor(undefined, qty)];
    if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "buy") {
      setBuyNowLines(lines);
      router.push("/checkout?buy=now");
      return;
    }

    /* one toast for every size added: "Added to cart" (with "View cart") or why a size couldn't go in */
    setAdding(true);
    try {
      for (const line of lines) await cart.add(line);
      notify.success("Added to cart", {
        description:
          lines.length === 1
            ? lineSummary(lines[0])
            : `${item.name}, ${pluralise(count, "item")}${colour ? `, ${colour.name}` : ""}, sizes ${lines.map((l) => l.options.at(-1)?.value).join(", ")}`,
        action: { label: "View cart", onClick: () => router.push("/account/cart") },
      });
    } catch (err) {
      /* no "Try again": some sizes may already be in the cart */
      notify.error(err, { title: "Couldn’t add to cart" });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-360 px-5 pt-8 pb-24 lg:px-10 lg:pt-12">
      <nav aria-label="Breadcrumb" className="mb-8 text-[14px] text-graphite">
        <Link href="/ready-made" className={`rounded-sm hover:text-ink hover:underline ${focus}`}>
          Shop
        </Link>
        {section && (
          <>
            <span aria-hidden> › </span>
            <Link href={`/ready-made/c/${section.slug}`} className={`rounded-sm hover:text-ink hover:underline ${focus}`}>
              {section.name}
            </Link>
          </>
        )}
        <span aria-hidden> › </span>
        <span aria-current="page" className="text-ink">
          {item.name}
        </span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
        {/* Photos: the chosen colour's photo when it has one */}
        <div className="lg:sticky lg:top-40 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-md bg-paper">
            {mainPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
              <img src={mainPhoto} alt={colour ? `${item.name} in ${colour.name}` : item.name} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full p-[10%]">
                <ProductArt kind={item.art} color={colour?.hex ?? item.color} />
              </div>
            )}
          </div>
          {(item.images.length > 1 || (colourImage && item.images.length > 0)) && (
            <div className="mt-4 flex flex-wrap gap-3">
              {colourImage && (
                <button
                  type="button"
                  aria-label={`Photo in ${colour!.name}`}
                  aria-pressed={photo === -1}
                  onClick={() => setPhoto(-1)}
                  className={`size-20 overflow-hidden rounded-md ring-2 transition-colors ${photo === -1 ? "ring-ink" : "ring-transparent hover:ring-line"} ${focus}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin */}
                  <img src={colourImage} alt="" className="h-full w-full object-cover" />
                </button>
              )}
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
        <form onSubmit={onSubmit} aria-labelledby={`${id}-title`} noValidate>
          {(section?.name ?? item.tag) && <p className="mb-2 text-[14px] font-semibold text-cyan-ink">{section?.name ?? item.tag}</p>}
          <h1 id={`${id}-title`} className="font-display text-[clamp(1.53rem,2.55vw,2.21rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-balance">
            {item.name}
          </h1>
          <p className="mt-5 text-[clamp(1.1rem,1.7vw,1.36rem)] font-semibold tracking-[-0.01em]">
            {onSale && (
              <>
                <span className="sr-only">Was </span>
                <s className="text-[0.8em] font-normal text-graphite">{formatCedi(item.was!)}</s> <span className="sr-only">now </span>
              </>
            )}
            {showFrom && <span className="text-[0.75em] font-normal text-graphite">From </span>}
            {formatCedi(onePrice)}
            <span className="text-[0.7em] font-normal text-graphite"> each</span>
          </p>
          {soldOut ? (
            <div className="mt-4 rounded-md border-2 border-[#c8102e]/40 bg-[#c8102e]/4 px-4 py-3">
              <p className="text-[16px] font-bold text-[#c8102e]">Sold out</p>
              <p className="mt-0.5 text-[15px] text-ink/80">This product is sold out at the moment, so it can&apos;t be bought. Please check back soon.</p>
            </div>
          ) : (
            item.stockNote && <p className="mt-2 text-[15px] font-semibold text-orange">{item.stockNote}</p>
          )}
          {item.description && <p className="mt-6 max-w-[60ch] whitespace-pre-line text-[16px] leading-relaxed text-ink/80">{item.description}</p>}

          {!soldOut && (
            <div className="mt-10 flex flex-col gap-9 border-t border-line pt-8">
              {item.colors.length > 0 && (
                <ColorSwatches
                  id={`${id}-colours`}
                  colors={item.colors}
                  value={colorId}
                  onChange={pickColour}
                  error={colorMissing ? "Choose a colour" : undefined}
                />
              )}

              {hasSizes ? (
                <div id={`${id}-sizes`}>
                  <SizeQuantityGrid
                    id={`${id}-sizes`}
                    sizes={item.sizes.map((s) => ({
                      id: s.id,
                      label: s.label,
                      disabled: s.soldOut,
                      ...(s.priceDelta ? { note: `+${formatCedi(s.priceDelta)}` } : {}),
                    }))}
                    values={counts}
                    onChange={(next) => {
                      setCounts(next);
                      if (sizeQuantityTotal(next) > 0) setSizeMissing(false);
                    }}
                    unit="items"
                    error={sizeMissing ? "Enter how many you want in at least one size." : undefined}
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor={`${id}-qty`} className="mb-3 block text-[16px] font-semibold">
                    Quantity
                  </label>
                  <input
                    id={`${id}-qty`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.valueAsNumber)}
                    className="h-13 w-32 rounded-md border border-line px-4 text-[16px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                  />
                </div>
              )}

              <div className="rounded-md border border-line p-6">
                <p className="text-[14px] text-graphite">
                  {pluralise(count, "item")}
                  {colour && `, ${colour.name}`}
                  {picked.length > 0 && `, ${picked.map((s) => `${s.label} × ${counts[s.id]}`).join(", ")}`}
                </p>
                <p className="mt-1 font-display text-[1.9rem] font-semibold tracking-[-0.02em]">
                  {showFrom && <span className="text-[0.6em] font-normal text-graphite">From </span>}
                  {formatCedi(Math.round((count > 0 ? total : onePrice) * 100) / 100)}
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="submit"
                    value="buy"
                    className="flex h-13 items-center justify-center rounded-full bg-orange text-[16px] font-semibold text-white transition-colors hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink"
                  >
                    Order now
                  </button>
                  <button
                    type="submit"
                    value="cart"
                    disabled={adding || cart.isAdding}
                    className="flex h-13 items-center justify-center rounded-full border-2 border-ink bg-white text-[16px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan"
                  >
                    Add to cart
                  </button>
                </div>
                <PaymentIcons variant="light" showSecureNote className="mt-4 items-center [&_ul]:justify-center" />
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
