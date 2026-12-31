"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import PromoCode from "@/components/cart/PromoCode";
import EmptyCart from "@/components/empty-state/EmptyCart";
import PaymentNotFound from "@/components/empty-state/PaymentNotFound";
import PaymentIcons from "@/components/ui/PaymentIcons";
import CheckoutSkeleton from "@/components/skeleton/account/CheckoutSkeleton";
import ProductArt from "@/components/products/ProductArt";
import { useBuyNow } from "@/hooks/useBuyNow";
import { buyNowLines } from "@/utils/buyNow";
import { useCart, useQuotedLines, useSavedPromo } from "@/hooks/useCart";
import { goToPayment, useOrderStatus, usePayOrder, usePlaceOrder } from "@/hooks/useCheckout";
import { useSession } from "@/hooks/useSession";
import { useSiteContent } from "@/hooks/useSiteContent";
import { errorManager, isApiError, type CheckoutInput } from "@/services";
import type { CartDisplayLine } from "@/types/cart";
import type {
  CheckoutViewProps,
  ConfirmationProps,
  FieldErrorProps,
  PaymentMethod,
  PaymentReturnProps,
  PlacedState,
  RadioCardProps,
  RetryPaymentProps,
  SectionProps,
} from "@/types/checkout";
import type { DeliveryMethod } from "@/types/product";
import { buyableSubtotal, lineTotal, promoDiscount, readPendingPayment, toLineInputs } from "@/utils/cart";
import { formatCedi, pluralise } from "@/utils/format";
import { notify } from "@/utils/toast";
import { focus } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[15px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30 user-invalid:border-orange";
const label = "mb-1.5 block text-[15px] font-semibold";

const PAYMENTS: { id: PaymentMethod; label: string; detail: string; pickupOnly?: boolean }[] = [
  { id: "momo", label: "Mobile Money", detail: "MTN MoMo, Telecel Cash or AT Money. We send a payment prompt to your phone." },
  { id: "card", label: "Visa or Mastercard", detail: "Pay securely by card with Paystack." },
  { id: "cash", label: "Pay at pickup", detail: "Pay with cash or MoMo when you collect.", pickupOnly: true },
];

/* how long the return page waits for Paystack to confirm before saying so */
const CONFIRM_FOR_MS = 2 * 60_000;

/* a message from the API under the input it belongs to */
function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-[14px] font-semibold text-[#c8102e]">
      {message}
    </p>
  );
}

/* "Try payment again" on an order whose online payment didn't start or didn't go through */
function RetryPayment({ number, phone, email }: RetryPaymentProps) {
  const pay = usePayOrder();
  const [error, setError] = useState<string | null>(null);
  const onClick = async () => {
    setError(null);
    const toast = `pay-${number}`;
    notify.loading("Opening payment…", { id: toast, description: `Order ${number}` });
    try {
      const payment = await pay.mutateAsync({ number, phone, email });
      notify.loading("Taking you to payment…", { id: toast, description: "Paystack opens in a moment." });
      goToPayment({ number, phone: phone ?? "" }, payment);
    } catch (err) {
      setError(errorManager.message(err));
      notify.error(err, {
        id: toast,
        title: "Payment didn’t start",
        retry: isApiError(err) && err.retryable ? () => void onClick() : undefined,
      });
    }
  };
  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={onClick}
        disabled={pay.isPending || pay.isSuccess}
        className={`inline-flex items-center justify-center rounded-full bg-orange px-7 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#e65c00] disabled:opacity-60 ${focus}`}
      >
        {pay.isPending || pay.isSuccess ? "Opening payment…" : "Try payment again"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-[14px] font-semibold text-[#c8102e]">
          {error}
        </p>
      )}
    </div>
  );
}

function Section({ step, title, children }: SectionProps) {
  return (
    <section aria-labelledby={`step-${step}`} className="reveal rounded-md border border-line p-5 sm:p-7">
      <h2 id={`step-${step}`} className="flex items-center gap-3 font-display text-[19px] font-bold tracking-[-0.02em]">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[14px] text-white">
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
          <span className="text-[16px] font-semibold">{title}</span>
          {aside && <span className="text-[15px] font-semibold">{aside}</span>}
        </span>
        <span className="mt-1 block text-[14px] leading-relaxed text-graphite">{detail}</span>
      </span>
      {badge && (
        <span className="absolute -top-2.5 right-4 rounded-full bg-orange px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-[0.06em] text-white">
          {badge}
        </span>
      )}
    </label>
  );
}

function Confirmation({ order, whatsapp, paymentError, email }: ConfirmationProps) {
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
      <h1 className="mt-6 font-display text-[clamp(1.61rem,2.89vw,2.21rem)] font-bold tracking-[-0.02em]">Thank you, order placed</h1>
      <p className="mt-3 text-[17px] text-ink/80">
        Your order number is <strong className="font-bold text-ink">{order.number}</strong>.
      </p>
      <p className="mx-auto mt-4 max-w-[48ch] text-[16px] leading-relaxed text-graphite">
        We will check your artwork and contact you on {order.phone} to confirm the details
        {paymentError ? ", or you can pay online below" : ""}.
        {order.rush ? " Your order is marked as rush and goes to the front of the queue." : ""}
      </p>
      {paymentError && (
        <>
          <p role="alert" className="mx-auto mt-4 max-w-[48ch] rounded-md bg-orange/10 px-4 py-3 text-[15px] font-semibold">
            {paymentError}
          </p>
          <RetryPayment number={order.number} phone={order.phone} email={email} />
        </>
      )}

      <dl className="mx-auto mt-8 max-w-sm divide-y divide-line rounded-md border border-line text-left text-[15px]">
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
          <dd className="font-display text-[18px] font-bold">{formatCedi(order.total)}</dd>
        </div>
      </dl>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center rounded-full bg-[#25d366] px-7 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#1ebe5b] ${focus}`}
        >
          Send your design files on WhatsApp
        </a>
        <Link href="/shop" className={`inline-flex items-center justify-center rounded-full border border-ink/20 px-7 py-3.5 text-[15px] font-semibold transition-colors hover:border-ink ${focus}`}>
          Keep shopping
        </Link>
      </div>
    </div>
  );
}

/* The page Paystack sends the shopper back to (/checkout?placed={number}): polls the order's
   payment status, then says paid, failed (with "Try payment again") or "still confirming". */
function PaymentReturn({ number, whatsapp }: PaymentReturnProps) {
  const [pending] = useState(() => readPendingPayment(number));
  const status = useOrderStatus(number, pending?.phone || undefined);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), CONFIRM_FOR_MS);
    return () => clearTimeout(t);
  }, []);

  const state = status.data?.paymentStatus;
  const help = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello EMFARSIS, I just paid for order ${number}.`)}`;
  const waiting = status.isPending || (state === "pending" && !gaveUp);
  const notFound = status.error && isApiError(status.error) && status.error.is("NOT_FOUND", "UNAUTHENTICATED", "FORBIDDEN");

  const title = waiting
    ? "Checking your payment…"
    : state === "paid"
      ? "Thank you, payment received"
      : state === "failed"
        ? "Your payment didn't go through"
        : status.error
          ? "We couldn't check your payment"
          : "We're still confirming your payment";
  const detail = waiting
    ? "This only takes a moment. Please keep this page open."
    : state === "paid"
      ? "We will check your artwork and contact you to confirm the details."
      : state === "failed"
        ? "Your order is saved. You can try paying again, or message us on WhatsApp."
        : status.error
          ? notFound
            ? "Open the order from your account, or message us on WhatsApp with your order number."
            : errorManager.message(status.error)
          : "Paystack hasn't told us the result yet. We will confirm by SMS or WhatsApp; you don't need to pay again.";

  return (
    <div className="mx-auto max-w-2xl py-10 text-center" aria-busy={waiting || undefined}>
      <span
        aria-hidden
        className={`animate-pop-in mx-auto grid size-20 place-items-center rounded-full ${state === "paid" ? "bg-cyan/15 text-cyan-ink" : "bg-paper text-graphite"}`}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {state === "paid" ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />}
        </svg>
      </span>
      <h1 className="mt-6 font-display text-[clamp(1.61rem,2.89vw,2.21rem)] font-bold tracking-[-0.02em]" aria-live="polite">
        {title}
      </h1>
      <p className="mt-3 text-[17px] text-ink/80">
        Your order number is <strong className="font-bold text-ink">{number}</strong>.
      </p>
      <p className="mx-auto mt-4 max-w-[48ch] text-[16px] leading-relaxed text-graphite">{detail}</p>
      {state === "failed" && <RetryPayment number={number} phone={pending?.phone || undefined} />}
      {!waiting && (
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <a
            href={help}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center justify-center rounded-full bg-[#25d366] px-7 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#1ebe5b] ${focus}`}
          >
            {state === "paid" ? "Send your design files on WhatsApp" : "Message us on WhatsApp"}
          </a>
          <Link href="/shop" className={`inline-flex items-center justify-center rounded-full border border-ink/20 px-7 py-3.5 text-[15px] font-semibold transition-colors hover:border-ink ${focus}`}>
            Keep shopping
          </Link>
        </div>
      )}
    </div>
  );
}

/* Checkout for the whole cart, or for one item when it came from "Order now" (?buy=now).
   After Paystack the shopper comes back to ?placed={number} and sees the payment result. */
export default function CheckoutView(props: CheckoutViewProps) {
  const params = useSearchParams();
  const { contact } = useSiteContent();
  const placed = params.get("placed");
  if (placed) return <PaymentReturn key={placed} number={placed} whatsapp={contact.whatsapp} />;
  if (params.get("payment") === "unknown") return <PaymentNotFound whatsapp={contact.whatsapp} />;
  return <CheckoutForm {...props} buyMode={params.get("buy") === "now"} />;
}

function CheckoutForm({ delivery, rush, buyMode }: CheckoutViewProps & { buyMode: boolean }) {
  const id = useId();
  const cart = useCart();
  const buyNow = useBuyNow();
  const { user, isPending: sessionPending } = useSession();
  const { contact: studio } = useSiteContent();
  const { whatsapp } = studio;
  const quotedBuyNow = useQuotedLines(buyNowLines(buyNow), buyMode);
  const promo = useSavedPromo();
  const place = usePlaceOrder();

  const [method, setMethod] = useState<DeliveryMethod>("pickup");
  const [isRush, setRush] = useState(false);
  const [payment, setPayment] = useState<PaymentMethod>("momo");
  const [placed, setPlaced] = useState<PlacedState | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  if (placed) return <Confirmation order={placed.order} whatsapp={whatsapp} paymentError={placed.paymentError} email={placed.email} />;

  const loading = sessionPending || (buyMode ? buyNow === null || quotedBuyNow.lines === null : cart === null);
  if (loading) return <CheckoutSkeleton />;

  const lines: CartDisplayLine[] = (buyMode ? quotedBuyNow.lines : cart?.lines) ?? [];
  if (lines.length === 0 || delivery.length === 0) return <EmptyCart />;

  const option = delivery.find((d) => d.id === method) ?? delivery[0];
  const isPickup = option.id === "pickup";
  const pay = !isPickup && payment === "cash" ? "momo" : payment;
  const subtotal = buyableSubtotal(lines);
  const discount = Math.min(subtotal, promoDiscount(promo, subtotal));
  const rushFee = isRush ? Math.round(subtotal * rush.rate * 100) / 100 : 0;
  const total = Math.max(0, Math.round((subtotal - discount + rushFee + option.fee) * 100) / 100);
  const me = user ?? undefined;
  const err = (name: string) => fields[name];
  const invalid = (name: string) => (fields[name] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${name}-error` } : {});

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const phone = text("phone");
    const email = text("email");
    /* a signed-in cart is read on the server; device lines (guest cart, buy now) are sent */
    const sendLines = buyMode || !cart?.signedIn;
    const input: CheckoutInput = {
      ...(sendLines ? { lines: toLineInputs(lines) } : {}),
      buyNow: buyMode,
      customer: { name: text("name"), phone, ...(email ? { email } : {}), ...(text("business") ? { business: text("business") } : {}) },
      delivery: isPickup
        ? { method: option.id }
        : { method: option.id, street: text("street"), city: text("city"), gps: text("gps"), landmark: text("landmark") },
      rush: isRush,
      payment: pay,
      ...(discount > 0 && promo ? { promoCode: promo.code } : {}),
      ...(text("notes") ? { notes: text("notes") } : {}),
    };

    await submit(input, phone, email);
  };

  /*
    One toast follows the order: "Placing your order…", then "Taking you to payment…" when it
    goes on to Paystack, "Order placed" when it doesn't, or the reason it failed. Field problems
    still show under their inputs; "Try again" is only offered when sending it again is safe.
  */
  const submit = async (input: CheckoutInput, phone: string, email: string) => {
    const toast = "place-order";
    setFields({});
    setFormError(null);
    notify.loading("Placing your order…", { id: toast });
    try {
      const result = await place.mutateAsync(input);
      if (result.payment) {
        notify.loading("Taking you to payment…", { id: toast, description: `Order ${result.order.number} is saved. Paystack opens in a moment.` });
        goToPayment({ number: result.order.number, phone }, result.payment);
        return;
      }
      if (result.paymentError)
        notify.warning("Order placed, but payment didn’t start", { id: toast, description: `Order ${result.order.number}. You can try paying again below.` });
      else notify.success("Order placed", { id: toast, description: `Order ${result.order.number}. We’ll contact you to confirm.` });
      setPlaced({ order: result.order, paymentError: result.paymentError, email: email || undefined });
      window.scrollTo({ top: 0 });
    } catch (error) {
      setFormError(errorManager.message(error));
      if (isApiError(error)) setFields(error.fields);
      const fieldsWrong = isApiError(error) && error.hasFieldErrors;
      notify.error(error, {
        id: toast,
        title: fieldsWrong ? "Please check your details" : "Couldn’t place your order",
        description: fieldsWrong ? "We’ve marked what needs changing." : undefined,
        /* no connection or too many tries: the order didn't go in. Not after a server error, which may have saved it. */
        retry: isApiError(error) && error.is("NETWORK", "RATE_LIMITED") ? () => void submit(input, phone, email) : undefined,
      });
    }
  };

  const busy = place.isPending || (place.isSuccess && !placed);

  return (
    <form onSubmit={onSubmit} className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
      <div className="flex flex-col gap-6">
        <div>
          <Link href={buyMode ? lines[0].href : "/account/cart"} className={`inline-flex items-center gap-1.5 rounded-sm text-[15px] font-semibold text-graphite hover:text-ink ${focus}`}>
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m15 6-6 6 6 6" />
            </svg>
            {buyMode ? "Back to product" : "Back to cart"}
          </Link>
          <h1 className="mt-3 font-display text-[clamp(1.61rem,2.89vw,2.21rem)] font-bold tracking-[-0.02em]">Checkout</h1>
          {buyMode && <p className="mt-2 text-[15px] text-graphite">Ordering this item on its own. Anything in your cart stays there for later.</p>}
        </div>

        <Section step={1} title="Your details">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-name`} className={label}>
                Full name
              </label>
              <input id={`${id}-name`} name="name" required autoComplete="name" defaultValue={me?.name} className={input} {...invalid("customer.name")} />
              <FieldError id={`${id}-customer.name-error`} message={err("customer.name")} />
            </div>
            <div>
              <label htmlFor={`${id}-phone`} className={label}>
                Phone or WhatsApp number
              </label>
              <input id={`${id}-phone`} name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="024 123 4567" defaultValue={me?.phone} className={input} {...invalid("customer.phone")} />
              <FieldError id={`${id}-customer.phone-error`} message={err("customer.phone")} />
            </div>
            <div>
              <label htmlFor={`${id}-email`} className={label}>
                Email <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input id={`${id}-email`} name="email" type="email" autoComplete="email" defaultValue={me?.email} className={input} {...invalid("customer.email")} />
              <FieldError id={`${id}-customer.email-error`} message={err("customer.email")} />
            </div>
            <div>
              <label htmlFor={`${id}-business`} className={label}>
                Business or church <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input id={`${id}-business`} name="business" autoComplete="organization" defaultValue={me?.business} className={input} {...invalid("customer.business")} />
              <FieldError id={`${id}-customer.business-error`} message={err("customer.business")} />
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
            <div className="animate-pop-in mt-5 flex flex-wrap items-start justify-between gap-4 rounded-md bg-paper p-5 text-[15px]">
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
                <input id={`${id}-street`} name="street" required autoComplete="street-address" placeholder="e.g. 12 Boundary Road, East Legon" defaultValue={me?.address} className={input} {...invalid("delivery.street")} />
                <FieldError id={`${id}-delivery.street-error`} message={err("delivery.street")} />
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
                  {...invalid("delivery.city")}
                />
                <FieldError id={`${id}-delivery.city-error`} message={err("delivery.city")} />
              </div>
              <div>
                <label htmlFor={`${id}-gps`} className={label}>
                  Ghana Post GPS <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input id={`${id}-gps`} name="gps" placeholder="e.g. GA-123-4567" className={`${input} uppercase placeholder:normal-case`} {...invalid("delivery.gps")} />
                <FieldError id={`${id}-delivery.gps-error`} message={err("delivery.gps")} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-landmark`} className={label}>
                  Nearest landmark or directions <span className="font-normal text-graphite">(optional)</span>
                </label>
                <input id={`${id}-landmark`} name="landmark" placeholder="e.g. Opposite the Shell station" className={input} {...invalid("delivery.landmark")} />
                <FieldError id={`${id}-delivery.landmark-error`} message={err("delivery.landmark")} />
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
          <PaymentIcons variant="light" showSecureNote className="mt-4" />
          <label htmlFor={`${id}-notes`} className={`${label} mt-6`}>
            Notes for our team <span className="font-normal text-graphite">(optional)</span>
          </label>
          <textarea
            id={`${id}-notes`}
            name="notes"
            rows={4}
            placeholder="Deadline, colours, wording, anything we should know"
            className="w-full rounded-md border border-line px-4 py-3 text-[15px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30"
          />
        </Section>
      </div>

      {/* Summary and the place-order button */}
      <aside aria-labelledby={`${id}-summary`} className="xl:sticky xl:top-40 xl:self-start">
        <div className="rounded-md border border-line p-6">
          <h2 id={`${id}-summary`} className="text-[19px] font-bold tracking-[-0.01em]">
            Order summary
          </h2>
          <ul className="mt-5 flex flex-col gap-4">
            {lines.map((l, i) => (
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
                  <span className="block truncate text-[15px] font-semibold">{l.name}</span>
                  <span className="block text-[14px] text-graphite">
                    {pluralise(l.quantity, l.unitLabel)}
                    {/* Shop products: "Royal blue · M" */}
                    {l.href.startsWith("/ready-made/") && l.options.length > 0 && ` · ${l.options.map((o) => o.value).join(" · ")}`}
                  </span>
                  {l.files && l.files.length > 0 && (
                    <span className="block text-[14px] text-cyan-ink">{pluralise(l.files.length, "design file")}</span>
                  )}
                  {(l.problem ?? err(`lines.${i}`)) && (
                    <span role="alert" className="block text-[14px] font-semibold text-[#c8102e]">
                      {l.problem ?? err(`lines.${i}`)}
                    </span>
                  )}
                </span>
                <span className="text-[15px] font-semibold">{formatCedi(lineTotal(l))}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-6 flex flex-col gap-3 border-t border-line pt-5 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt>Subtotal</dt>
              <dd className="font-semibold">{formatCedi(subtotal)}</dd>
            </div>
            {discount > 0 && promo && (
              <div className="flex justify-between gap-4">
                <dt>Promo {promo.code}</dt>
                <dd className="font-semibold">−{formatCedi(discount)}</dd>
              </div>
            )}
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
            <span className="text-[17px] font-semibold">Total</span>
            <span aria-live="polite" className="font-display text-[1.75rem] font-bold tracking-[-0.02em]">
              {formatCedi(total)}
            </span>
          </div>

          {formError && (
            <p role="alert" className="mt-5 rounded-md bg-orange/10 px-4 py-3 text-[14px] font-semibold">
              {formError}
              {err("payment") && err("payment") !== formError ? ` ${err("payment")}` : ""}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="mt-6 flex h-13 w-full disabled:opacity-60 items-center justify-center gap-2 rounded-full bg-orange text-[16px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
          >
            {busy ? (pay === "cash" ? "Placing order…" : "Opening payment…") : "Place order"}
          </button>
          <p className="mt-3 text-[14px] leading-relaxed text-graphite">
            {pay === "cash"
              ? "Nothing is charged now. You pay when you collect your order."
              : "Next you pay securely with Paystack. We check your artwork before printing."}
          </p>

          <div className="mt-6 border-t border-line pt-5">
            <PromoCode subtotal={subtotal} />
          </div>
        </div>
      </aside>
    </form>
  );
}
