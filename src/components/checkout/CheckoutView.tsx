"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import EmptyCart from "@/components/empty-state/EmptyCart";
import ProductArt from "@/components/products/ProductArt";
import { useBuyNow } from "@/hooks/useBuyNow";
import { useCart } from "@/hooks/useCart";
import { useSession } from "@/hooks/useSession";
import { useSiteContent } from "@/hooks/useSiteContent";
import type { CartLine } from "@/types/cart";
import type { CheckoutViewProps, PaymentMethod, PlacedOrder, RadioCardProps, SectionProps } from "@/types/checkout";
import type { DeliveryMethod } from "@/types/product";
import { setBuyNow } from "@/utils/buyNow";
import { cartSubtotal, clearCart, lineTotal } from "@/utils/cart";
import { formatCedi, pluralise } from "@/utils/format";
import { focus } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[16px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30 user-invalid:border-orange";
const label = "mb-1.5 block text-[16px] font-semibold";

const PAYMENTS: { id: PaymentMethod; label: string; detail: string; pickupOnly?: boolean }[] = [
  { id: "momo", label: "Mobile Money", detail: "MTN MoMo, Telecel Cash or AT Money. We send a payment prompt to your phone." },
  { id: "card", label: "Visa or Mastercard", detail: "Pay securely by card once we confirm your artwork." },
  { id: "cash", label: "Pay at pickup", detail: "Pay with cash or MoMo when you collect.", pickupOnly: true },
];

function Section({ step, title, children }: SectionProps) {
  return (
    <section aria-labelledby={`step-${step}`} className="reveal rounded-md border border-line p-5 sm:p-7">
      <h2 id={`step-${step}`} className="flex items-center gap-3 font-display text-[21px] font-bold tracking-[-0.02em]">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[15px] text-white">
          {step}
        </span>
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function RadioCard({ name, value, checked, onChange, title, detail, aside, badge }: RadioCardProps) {
  return (
    <label
      className={`relative flex cursor-pointer gap-3 rounded-md border p-4 transition-[border-color,background-color,box-shadow] has-checked:border-ink has-checked:bg-paper has-checked:shadow-[inset_0_0_0_1px_var(--color-ink)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan ${
        checked ? "" : "border-line hover:border-ink/40"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-line peer-checked:border-ink peer-checked:[&>span]:scale-100"
      >
        <span className="size-2.5 scale-0 rounded-full bg-ink transition-transform" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="text-[17px] font-semibold">{title}</span>
          {aside && <span className="text-[16px] font-semibold">{aside}</span>}
        </span>
        <span className="mt-1 block text-[15px] leading-relaxed text-graphite">{detail}</span>
      </span>
      {badge && (
        <span className="absolute -top-2.5 right-4 rounded-full bg-orange px-2.5 py-0.5 text-[13px] font-bold uppercase tracking-[0.06em] text-white">
          {badge}
        </span>
      )}
    </label>
  );
}

function Confirmation({ order, whatsapp }: { order: PlacedOrder; whatsapp: string }) {
  const message = [
    `Hello EMFARSIS, I just placed order ${order.number}.`,
    "",
    ...order.lines.map((l, i) => `${i + 1}. ${l.name}, ${pluralise(l.quantity, l.unitLabel)}: ${formatCedi(lineTotal(l))}`),
    "",
    `${order.deliveryLabel}${order.rush ? ", rush order" : ""}`,
    `Total: ${formatCedi(order.total)}`,
  ].join("\n");

  return (
    <div className="mx-auto max-w-2xl py-10 text-center">
      <span aria-hidden className="animate-pop-in mx-auto grid size-20 place-items-center rounded-full bg-cyan/15 text-cyan-ink">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h1 className="mt-6 font-display text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.02em]">Thank you, order placed</h1>
      <p className="mt-3 text-[18px] text-ink/80">
        Your order number is <strong className="font-bold text-ink">{order.number}</strong>.
      </p>
      <p className="mx-auto mt-4 max-w-[48ch] text-[17px] leading-relaxed text-graphite">
        We will check your artwork and contact you on {order.phone} to confirm the details
        {order.payment === "momo" ? " and send a MoMo payment prompt" : order.payment === "card" ? " and send a card payment link" : ""}.
        {order.rush ? " Your order is marked as rush and goes to the front of the queue." : ""}
      </p>

      <dl className="mx-auto mt-8 max-w-sm divide-y divide-line rounded-md border border-line text-left text-[16px]">
        <div className="flex justify-between gap-4 px-5 py-3">
          <dt className="text-graphite">Items</dt>
          <dd className="font-semibold">{pluralise(order.lines.length, "item")}</dd>
        </div>
        <div className="flex justify-between gap-4 px-5 py-3">
          <dt className="text-graphite">Pickup or delivery</dt>
          <dd className="text-right font-semibold">{order.deliveryLabel}</dd>
        </div>
        <div className="flex justify-between gap-4 px-5 py-3">
          <dt className="text-graphite">Total</dt>
          <dd className="font-display text-[19px] font-bold">{formatCedi(order.total)}</dd>
        </div>
      </dl>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center rounded-full bg-[#25d366] px-7 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-[#1ebe5b] ${focus}`}
        >
          Send your design files on WhatsApp
        </a>
        <Link href="/shop" className={`inline-flex items-center justify-center rounded-full border border-ink/20 px-7 py-3.5 text-[16px] font-semibold transition-colors hover:border-ink ${focus}`}>
          Keep shopping
        </Link>
      </div>
    </div>
  );
}

/* Checkout for the whole cart, or for one item when it came from "Buy now" (?buy=now).
   Payment is not taken here yet: the order is confirmed and paid for by phone or WhatsApp. */
export default function CheckoutView({ delivery, rush }: CheckoutViewProps) {
  const id = useId();
  const buyMode = useSearchParams().get("buy") === "now";
  const cart = useCart();
  const buyNow = useBuyNow();
  const session = useSession();
  const { contact: studio } = useSiteContent();
  const { whatsapp } = studio;

  const [method, setMethod] = useState<DeliveryMethod>("pickup");
  const [isRush, setRush] = useState(false);
  const [payment, setPayment] = useState<PaymentMethod>("momo");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  if (placed) return <Confirmation order={placed} whatsapp={whatsapp} />;

  const loading = cart === null || buyNow === null || session === null;
  if (loading) {
    return (
      <div aria-busy="true" aria-label="Loading checkout" className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="h-96 animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
        <div className="h-72 rounded-md bg-paper" />
      </div>
    );
  }

  const lines: CartLine[] = buyMode ? (buyNow.line ? [buyNow.line] : []) : cart;
  if (lines.length === 0) return <EmptyCart />;

  const option = delivery.find((d) => d.id === method) ?? delivery[0];
  const isPickup = option.id === "pickup";
  const pay = !isPickup && payment === "cash" ? "momo" : payment;
  const subtotal = cartSubtotal(lines);
  const rushFee = isRush ? Math.round(subtotal * rush.rate * 100) / 100 : 0;
  const total = Math.round((subtotal + rushFee + option.fee) * 100) / 100;
  const me = session || undefined;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setPlaced({
      number: `EMF-${Math.floor(10000 + Math.random() * 90000)}`,
      lines,
      phone: String(data.get("phone") ?? ""),
      deliveryLabel: option.label,
      rush: isRush,
      payment: pay,
      total,
    });
    if (buyMode) setBuyNow(null);
    else clearCart();
    window.scrollTo({ top: 0 });
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
      <div className="flex flex-col gap-6">
        <div>
          <Link href={buyMode ? lines[0].href : "/account/cart"} className={`inline-flex items-center gap-1.5 rounded-sm text-[16px] font-semibold text-graphite hover:text-ink ${focus}`}>
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m15 6-6 6 6 6" />
            </svg>
            {buyMode ? "Back to product" : "Back to cart"}
          </Link>
          <h1 className="mt-3 font-display text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold tracking-[-0.02em]">Checkout</h1>
          {buyMode && <p className="mt-2 text-[16px] text-graphite">Buying this item on its own. Anything in your cart stays there for later.</p>}
        </div>

        <Section step={1} title="Your details">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-name`} className={label}>
                Full name
              </label>
              <input id={`${id}-name`} name="name" required autoComplete="name" defaultValue={me?.name} className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-phone`} className={label}>
                Phone or WhatsApp number
              </label>
              <input id={`${id}-phone`} name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="024 123 4567" defaultValue={me?.phone} className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-email`} className={label}>
                Email <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input id={`${id}-email`} name="email" type="email" autoComplete="email" defaultValue={me?.email} className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-business`} className={label}>
                Business or church <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input id={`${id}-business`} name="business" autoComplete="organization" defaultValue={me?.business} className={input} />
            </div>
          </div>
        </Section>

        <Section step={2} title="Pickup or delivery">
          <div className="grid gap-3 md:grid-cols-3">
            {delivery.map((d) => (
              <RadioCard
                key={d.id}
                name="delivery"
                value={d.id}
                checked={method === d.id}
                onChange={() => setMethod(d.id)}
                title={d.label}
                detail={d.timing}
                aside={d.price}
              />
            ))}
          </div>

          {isPickup ? (
            <div className="animate-pop-in mt-5 flex flex-wrap items-start justify-between gap-4 rounded-md bg-paper p-5 text-[16px]">
              <div>
                <p className="font-semibold">Pick up from our studio, {studio.location}</p>
                <p className="mt-1 text-graphite">{studio.hours.join(". ")}</p>
              </div>
              <Link href="/contact#find-us" className={`rounded-sm font-semibold text-cyan-ink underline underline-offset-4 ${focus}`}>
                See it on the map
              </Link>
            </div>
          ) : (
            <div className="animate-pop-in mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-street`} className={label}>
                  Street address or area
                </label>
                <input id={`${id}-street`} name="street" required autoComplete="street-address" placeholder="e.g. 12 Boundary Road, East Legon" defaultValue={me?.address} className={input} />
              </div>
              <div>
                <label htmlFor={`${id}-city`} className={label}>
                  Town or city
                </label>
                <input
                  id={`${id}-city`}
                  name="city"
                  required
                  autoComplete="address-level2"
                  defaultValue={option.id === "accra" ? "Accra" : ""}
                  key={option.id}
                  className={input}
                />
              </div>
              <div>
                <label htmlFor={`${id}-gps`} className={label}>
                  Ghana Post GPS <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input id={`${id}-gps`} name="gps" placeholder="e.g. GA-123-4567" className={`${input} uppercase placeholder:normal-case`} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-landmark`} className={label}>
                  Nearest landmark or directions <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input id={`${id}-landmark`} name="landmark" placeholder="e.g. Opposite the Shell station" className={input} />
              </div>
            </div>
          )}
        </Section>

        <Section step={3} title="How fast do you need it?">
          <div className="grid gap-3 md:grid-cols-2">
            <RadioCard
              name="speed"
              value="standard"
              checked={!isRush}
              onChange={() => setRush(false)}
              title="Standard"
              detail="Printed in the normal queue, ready in 2 to 5 working days depending on the product."
              aside="Included"
            />
            <RadioCard
              name="speed"
              value="rush"
              checked={isRush}
              onChange={() => setRush(true)}
              title={`Rush order (+${Math.round(rush.rate * 100)}%)`}
              detail={rush.timing}
              aside={`+${formatCedi(Math.round(subtotal * rush.rate * 100) / 100)}`}
              badge="Fastest"
            />
          </div>
        </Section>

        <Section step={4} title="Payment">
          <div className="grid gap-3">
            {PAYMENTS.filter((p) => !p.pickupOnly || isPickup).map((p) => (
              <RadioCard key={p.id} name="payment" value={p.id} checked={pay === p.id} onChange={() => setPayment(p.id)} title={p.label} detail={p.detail} />
            ))}
          </div>
          <label htmlFor={`${id}-notes`} className={`${label} mt-6`}>
            Notes for our team <span className="font-normal text-graphite">(optional)</span>
          </label>
          <textarea
            id={`${id}-notes`}
            name="notes"
            rows={4}
            placeholder="Deadline, colours, wording, anything we should know"
            className="w-full rounded-md border border-line px-4 py-3 text-[16px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30"
          />
        </Section>
      </div>

      {/* Summary and the place-order button */}
      <aside aria-labelledby={`${id}-summary`} className="xl:sticky xl:top-40 xl:self-start">
        <div className="rounded-md border border-line p-6">
          <h2 id={`${id}-summary`} className="text-[21px] font-bold tracking-[-0.01em]">
            Order summary
          </h2>
          <ul className="mt-5 flex flex-col gap-4">
            {lines.map((l) => (
              <li key={l.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-start gap-3">
                <span className={`block aspect-square overflow-hidden rounded-md bg-paper ${l.image ? "" : "p-[12%]"}`}>
                  {l.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
                    <img src={l.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ProductArt kind={l.art} color={l.color} />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-semibold">{l.name}</span>
                  <span className="block text-[15px] text-graphite">{pluralise(l.quantity, l.unitLabel)}</span>
                  {l.files && l.files.length > 0 && (
                    <span className="block text-[15px] text-cyan-ink">{pluralise(l.files.length, "design file")}</span>
                  )}
                </span>
                <span className="text-[16px] font-semibold">{formatCedi(lineTotal(l))}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-6 flex flex-col gap-3 border-t border-line pt-5 text-[16px]">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd className="font-semibold">{formatCedi(subtotal)}</dd>
            </div>
            {isRush && (
              <div className="animate-pop-in flex justify-between gap-4">
                <dt>Rush order ({Math.round(rush.rate * 100)}%)</dt>
                <dd className="font-semibold">{formatCedi(rushFee)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt>{option.label}</dt>
              <dd className="font-semibold">{option.fee ? formatCedi(option.fee) : "Free"}</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
            <span className="text-[18px] font-semibold">Total</span>
            <span aria-live="polite" className="font-display text-[1.75rem] font-bold tracking-[-0.02em]">
              {formatCedi(total)}
            </span>
          </div>

          <button
            type="submit"
            className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-full bg-orange text-[17px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
          >
            Place order
          </button>
          <p className="mt-3 text-[15px] leading-relaxed text-graphite">
            Nothing is charged yet. We check your artwork first, then confirm the price and payment with you.
          </p>
        </div>
      </aside>
    </form>
  );
}
