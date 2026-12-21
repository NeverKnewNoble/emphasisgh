"use client";

import Link from "next/link";
import EmptyCart from "@/components/empty-state/EmptyCart";
import ProductArt from "@/components/products/ProductArt";
import { useCart } from "@/hooks/useCart";
import type { CartLineProps, CartViewProps } from "@/types/cart";
import { cartSubtotal, lineTotal, lineUnitPrice, removeFromCart, setLineQuantity, whatsappOrderUrl } from "@/utils/cart";
import { formatCedi, pluralise } from "@/utils/format";
import PromoCode from "./PromoCode";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

function CartLineRow({ line }: CartLineProps) {
  const step = line.minQuantity > 1 ? line.minQuantity : 1;
  const each = lineUnitPrice(line);
  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)] gap-5 py-6 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
      <Link href={line.href} className={`block aspect-square overflow-hidden rounded-md bg-paper ${line.image ? "" : "p-[10%]"} ${focus}`} tabIndex={-1} aria-hidden>
        {line.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
          <img src={line.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <ProductArt kind={line.art} color={line.color} />
        )}
      </Link>

      <div className="min-w-0">
        <h2 className="text-[18px] font-semibold">
          <Link href={line.href} className={`rounded-sm hover:underline hover:underline-offset-4 ${focus}`}>
            {line.name}
          </Link>
        </h2>
        <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-graphite">
          {line.options.map((o) => (
            <div key={o.label} className="flex gap-1">
              <dt>{o.label}:</dt>
              <dd className="text-ink/80">{o.value}</dd>
            </div>
          ))}
        </dl>
        {line.files && line.files.length > 0 && (
          <p className="mt-2 flex items-center gap-1.5 text-[15px] text-graphite">
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7" />
            </svg>
            {line.files.length === 1 ? line.files[0].name : `${line.files.length} design files`}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center rounded-full border border-line">
            <button
              type="button"
              aria-label={`Fewer ${line.name}`}
              disabled={line.quantity <= line.minQuantity}
              onClick={() => setLineQuantity(line.id, line.quantity - step)}
              className={`grid size-10 place-items-center rounded-full text-[19px] disabled:opacity-30 ${focus}`}
            >
              −
            </button>
            <label htmlFor={`qty-${line.id}`} className="sr-only">
              Quantity of {line.name}
            </label>
            <input
              id={`qty-${line.id}`}
              type="number"
              inputMode="numeric"
              min={line.minQuantity}
              value={line.quantity}
              onChange={(e) => {
                const v = e.target.valueAsNumber;
                if (Number.isFinite(v)) setLineQuantity(line.id, Math.floor(v));
              }}
              className="h-10 w-16 bg-transparent text-center text-[16px] font-semibold outline-none [appearance:textfield] focus:ring-2 focus:ring-cyan/30 [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              aria-label={`More ${line.name}`}
              onClick={() => setLineQuantity(line.id, line.quantity + step)}
              className={`grid size-10 place-items-center rounded-full text-[19px] ${focus}`}
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={() => removeFromCart(line.id)}
            className={`rounded-sm text-[15px] font-semibold text-graphite underline underline-offset-4 hover:text-ink ${focus}`}
          >
            Remove
          </button>
        </div>
      </div>

      <div className="col-start-2 sm:col-start-3 sm:text-right">
        <p className="text-[18px] font-semibold">{formatCedi(lineTotal(line))}</p>
        <p className="mt-0.5 text-[14px] text-graphite">
          {formatCedi(each)} per {line.unitLabel}
        </p>
      </div>
    </li>
  );
}

export default function CartView({ delivery, whatsapp }: CartViewProps) {
  const lines = useCart();

  // still reading the saved cart in the browser
  if (lines === null) {
    return (
      <div aria-busy="true" aria-label="Loading your cart" className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="h-64 animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
        <div className="h-64 rounded-md bg-paper" />
      </div>
    );
  }

  if (lines.length === 0) return <EmptyCart />;

  const subtotal = cartSubtotal(lines);

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-10">
      <div>
        <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-[-0.02em]">
          Your cart <span className="text-graphite">({pluralise(lines.length, "item")})</span>
        </h1>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {lines.map((l) => (
            <CartLineRow key={l.id} line={l} />
          ))}
        </ul>
        <Link href="/shop" className={`mt-6 inline-block rounded-sm text-[16px] font-semibold text-cyan-ink underline-offset-4 hover:underline ${focus}`}>
          Continue shopping
        </Link>
      </div>

      <aside aria-labelledby="summary-title" className="xl:sticky xl:top-40 xl:self-start">
        <div className="rounded-md border border-line p-6">
          <h2 id="summary-title" className="text-[21px] font-bold tracking-[-0.01em]">
            Order summary
          </h2>
          <dl className="mt-5 flex flex-col gap-3 text-[16px]">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="font-semibold">{formatCedi(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt>Delivery</dt>
              <dd className="text-right text-graphite">Free pickup, or from {delivery.find((d) => d.fee > 0)?.price}</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
            <span className="text-[17px] font-semibold">Total before delivery</span>
            <span className="font-display text-[1.6rem] font-semibold tracking-[-0.02em]">{formatCedi(subtotal)}</span>
          </div>

          <Link
            href="/checkout"
            className={`mt-6 flex h-13 items-center justify-center gap-2 rounded-full bg-orange text-[17px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] motion-reduce:hover:translate-y-0 ${focus}`}
          >
            Go to checkout
          </Link>
          <a
            href={whatsappOrderUrl(lines, whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-3 flex h-12 items-center justify-center rounded-full border border-ink/20 text-[16px] font-semibold transition-colors hover:border-ink ${focus}`}
          >
            Or send the order on WhatsApp
          </a>
          <p className="mt-3 text-[15px] leading-relaxed text-graphite">
            Choose pickup or delivery, and rush printing if you need it fast, at checkout.
          </p>

          <div className="mt-6 border-t border-line pt-5">
            <PromoCode />
          </div>
        </div>
      </aside>
    </div>
  );
}
