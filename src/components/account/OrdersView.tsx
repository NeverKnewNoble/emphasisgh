"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import OrdersSkeleton from "@/components/skeleton/account/OrdersSkeleton";
import EmptyOrders from "@/components/empty-state/EmptyOrders";
import SignedOut from "@/components/empty-state/SignedOut";
import ProductArt from "@/components/products/ProductArt";
import { useSession } from "@/hooks/useSession";
import { accountQueries } from "@/queries/account";
import { errorManager } from "@/services";
import type { OrderCardProps, OrderProgressProps, OrdersViewProps } from "@/types/account";
import { formatCedi, formatDate, pluralise } from "@/utils/format";
import { isOpenOrder, ORDER_STEPS, orderTotal, statusLabel } from "@/utils/orders";
import { focus, textLink } from "@/utils/ui";

/* The five studio steps as a progress track; the current step is announced */
function OrderProgress({ status, fulfilment }: OrderProgressProps) {
  const at = ORDER_STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1.5">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} aria-current={i === at ? "step" : undefined} className="min-w-0">
          <span className={`block h-1.5 rounded-full ${i <= at ? (i === at && status !== "completed" ? "bg-orange" : "bg-ink") : "bg-line"}`} />
          <span className={`mt-2 hidden text-[12px] leading-tight sm:block ${i === at ? "font-semibold text-ink" : "text-graphite"}`}>
            {statusLabel(step, fulfilment)}
          </span>
          <span className="sr-only sm:hidden">
            {statusLabel(step, fulfilment)}
            {i < at ? ", done" : i === at ? ", current step" : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}

function OrderCard({ order, whatsapp }: OrderCardProps) {
  const open = isOpenOrder(order);
  const ask = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello EMFARSIS, I'm asking about order ${order.id}.`)}`;
  const label = order.cancelled ? "Cancelled" : statusLabel(order.status, order.fulfilment);

  return (
    <li className="rounded-md border border-line bg-white">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <h3 className="text-[17px] font-bold">Order {order.id}</h3>
          <p className="mt-0.5 text-[14px] text-graphite">Placed {formatDate(order.placed)}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[13px] font-semibold ${
            order.status === "ready" ? "bg-orange text-white" : open ? "bg-cyan/15 text-cyan-ink" : "bg-paper text-graphite"
          }`}
        >
          {label}
        </span>
      </div>

      <div className="px-5 py-5 sm:px-6">
        {open && (
          <div className="mb-6">
            <OrderProgress status={order.status} fulfilment={order.fulfilment} />
            {order.due && (
              <p className="mt-4 text-[15px]">
                {order.status === "ready"
                  ? order.fulfilment === "pickup"
                    ? `Ready to collect from ${order.where}.`
                    : `On its way to ${order.where}.`
                  : `${order.fulfilment === "pickup" ? "Ready for pickup" : `Delivered to ${order.where}`} by ${formatDate(order.due, false)}.`}
              </p>
            )}
          </div>
        )}

        <ul className="divide-y divide-line">
          {order.lines.map((l, i) => (
            <li key={`${l.name}-${i}`} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-4 py-3 first:pt-0 last:pb-0">
              <div aria-hidden className="aspect-square rounded-md bg-paper p-1.5">
                <ProductArt kind={l.art} color={l.color} />
              </div>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold">{l.name}</p>
                <p className="text-[14px] text-graphite">
                  {pluralise(l.quantity, l.unitLabel)}, {l.details}
                </p>
                {!open && (
                  <Link href={l.href} className={`mt-1 inline-block text-[14px] ${textLink}`}>
                    Buy again
                  </Link>
                )}
              </div>
              <p className="text-[15px] font-semibold">{formatCedi(l.total)}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-paper/60 px-5 py-4 sm:px-6">
        <p className="text-[15px]">
          Total <span className="font-bold">{formatCedi(orderTotal(order))}</span>
          <span className="text-graphite">
            {" "}
            {order.delivery ? `incl. ${formatCedi(order.delivery)} delivery` : `${order.fulfilment === "pickup" ? "pickup, " : ""}no delivery fee`}
          </span>
        </p>
        <a href={ask} target="_blank" rel="noopener noreferrer" className={`rounded-sm text-[14px] font-semibold underline underline-offset-4 hover:text-cyan-ink ${focus}`}>
          Ask about this order
        </a>
      </div>
    </li>
  );
}

export default function OrdersView({ whatsapp }: OrdersViewProps) {
  const { user, isPending } = useSession();
  const query = useQuery(accountQueries.orders(!!user));

  if (isPending) return <OrdersSkeleton />;
  if (!user)
    return <SignedOut what="your orders" reason="Follow each order from proof to pickup, and reorder past prints in a couple of clicks." />;
  if (query.isPending) return <OrdersSkeleton />;
  if (query.isError)
    return (
      <p role="alert" className="text-[16px] text-graphite">
        {errorManager.message(query.error)}
      </p>
    );

  const orders = query.data;
  if (orders.length === 0) return <EmptyOrders whatsapp={whatsapp} />;

  const current = orders.filter(isOpenOrder);
  const past = orders.filter((o) => !isOpenOrder(o));

  return (
    <>
      <h1 className="font-display text-[clamp(1.53rem,2.55vw,2.04rem)] font-semibold tracking-[-0.02em]">My orders</h1>
      <p className="mt-2 text-[15px] text-graphite">{pluralise(current.length, "order")} in progress, {past.length} completed.</p>

      {current.length > 0 && (
        <section aria-labelledby="current-orders" className="mt-10">
          <h2 id="current-orders" className="mb-4 text-[18px] font-bold">
            In progress
          </h2>
          <ul className="flex flex-col gap-5">
            {current.map((o) => (
              <OrderCard key={o.id} order={o} whatsapp={whatsapp} />
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section aria-labelledby="past-orders" className="mt-12">
          <h2 id="past-orders" className="mb-4 text-[18px] font-bold">
            Past orders
          </h2>
          <ul className="flex flex-col gap-5">
            {past.map((o) => (
              <OrderCard key={o.id} order={o} whatsapp={whatsapp} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
