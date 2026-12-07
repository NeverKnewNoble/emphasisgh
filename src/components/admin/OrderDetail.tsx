"use client";

import Link from "next/link";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useAdminSession } from "@/hooks/useAdmin";
import type { AdminOrder, AdminOrderDetailProps, AdminOrderStatus } from "@/types/admin";
import { ADMIN_STATUSES, adminLineTotal, adminSubtotal, adminTotal, formatDateTime, isOpen, STATUS_LABELS } from "@/utils/adminOrders";
import { formatCedi, pluralise } from "@/utils/format";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import { PaymentBadge, StatusBadge } from "./Badges";
import PageHeader from "./PageHeader";

const panel = "rounded-md bg-white ring-1 ring-line";
const panelTitle = "border-b border-line px-5 py-4 text-[16px] font-bold";

/* The next step in the agreed workflow, offered as a one-click button */
const NEXT: Partial<Record<AdminOrderStatus, AdminOrderStatus>> = { new: "proof", proof: "printing", printing: "ready", ready: "completed" };

const waLink = (phone: string, text: string) => `https://wa.me/233${phone.replace(/\D/g, "").replace(/^0/, "")}?text=${encodeURIComponent(text)}`;

export default function OrderDetail({ order: initial }: AdminOrderDetailProps) {
  const id = useId();
  const session = useAdminSession();
  // TODO: save status, payment and notes to the database; changes here last for this visit only
  const [order, setOrder] = useState<AdminOrder>(initial);
  const [nextStatus, setNextStatus] = useState<AdminOrderStatus>(NEXT[initial.status] ?? initial.status);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const staff = session ? session.name : "Staff";

  const updateStatus = (status: AdminOrderStatus, text = note.trim()) => {
    if (status === order.status && !text) {
      setMessage("Choose a different status or add a note.");
      return;
    }
    setOrder((o) => ({
      ...o,
      status,
      history: [...o.history, { status, at: new Date().toISOString(), by: staff, note: text || undefined }],
    }));
    setNextStatus(NEXT[status] ?? status);
    setNote("");
    setMessage(status === order.status ? "Note added." : `Status changed to ${STATUS_LABELS[status]}.`);
  };

  const markPaid = () => {
    setOrder((o) => ({
      ...o,
      payment: { ...o.payment, status: "paid", reference: o.payment.reference ?? "Recorded by staff" },
      history: [...o.history, { status: o.status, at: new Date().toISOString(), by: staff, note: "Payment recorded as received." }],
    }));
    setMessage("Payment recorded.");
  };

  const quickNext = NEXT[order.status];
  const unpaid = order.payment.status === "pending" || order.payment.status === "failed";

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title={`Order ${order.id}`}
        description={`Placed ${formatDateTime(order.placed)} by ${order.customer.name}`}
        actions={
          <div className="flex items-center gap-3">
            <PaymentBadge status={order.payment.status} />
            <StatusBadge status={order.status} />
          </div>
        }
      />

      <p role="status" className="mb-5 rounded-md bg-cyan/10 px-4 py-3 text-[15px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {order.customerNote && (
            <div className="rounded-md bg-orange/[0.08] px-5 py-4">
              <p className="text-[13px] font-semibold text-orange">Note from the customer</p>
              <p className="mt-1 text-[15px] leading-relaxed">{order.customerNote}</p>
            </div>
          )}

          <section aria-labelledby={`${id}-items`} className={panel}>
            <h2 id={`${id}-items`} className={panelTitle}>
              Items <span className="font-normal text-graphite">({order.lines.length})</span>
            </h2>
            <ul className="divide-y divide-line">
              {order.lines.map((l) => (
                <li key={l.productId + l.product} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 px-5 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]">
                  <div aria-hidden className="aspect-square rounded-md bg-paper p-1.5">
                    <ProductArt kind={l.art} color={l.color} />
                  </div>
                  <div className="min-w-0">
                    <Link href={`/admin/products/${l.productId}`} className={`text-[15px] font-semibold hover:underline hover:underline-offset-4 ${focus}`}>
                      {l.product}
                    </Link>
                    <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[14px]">
                      {l.options.map((o) => (
                        <div key={o.label} className="contents">
                          <dt className="text-graphite">{o.label}</dt>
                          <dd>{o.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="col-start-2 text-[14px] sm:col-start-3 sm:text-right">
                    <p className="text-[15px] font-semibold">{formatCedi(adminLineTotal(l))}</p>
                    <p className="text-graphite">
                      {pluralise(l.quantity, l.unitLabel)} at {formatCedi(l.unitPrice)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-line px-5 py-4 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-graphite">Subtotal</dt>
                <dd>{formatCedi(adminSubtotal(order))}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-graphite">{order.fulfilment === "pickup" ? "Pickup" : "Delivery"}</dt>
                <dd>{order.delivery ? formatCedi(order.delivery) : "Free"}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-[16px] font-bold">
                <dt>Total</dt>
                <dd>{formatCedi(adminTotal(order))}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby={`${id}-history`} className={panel}>
            <h2 id={`${id}-history`} className={panelTitle}>
              History
            </h2>
            <ol className="px-5 py-5">
              {[...order.history].reverse().map((e, i) => (
                <li key={e.at + i} className="group relative flex gap-4 pb-6 last:pb-0">
                  <span aria-hidden className="relative flex w-3 justify-center">
                    <span className={`mt-1.5 size-3 rounded-full ${i === 0 ? "bg-orange" : "bg-line"}`} />
                    <span className="absolute top-5 bottom-[-0.25rem] w-px bg-line group-last:hidden" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold">{STATUS_LABELS[e.status]}</p>
                    <p className="text-[13px] text-graphite">
                      {formatDateTime(e.at)}, by {e.by}
                    </p>
                    {e.note && <p className="mt-1 text-[14px] text-ink/80">{e.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section aria-labelledby={`${id}-status`} className={panel}>
            <h2 id={`${id}-status`} className={panelTitle}>
              Update status
            </h2>
            <div className="flex flex-col gap-4 px-5 py-5">
              {isOpen(order) && quickNext && (
                <button type="button" onClick={() => updateStatus(quickNext, "")} className={`${primaryButton} w-full`}>
                  Mark as {STATUS_LABELS[quickNext].toLowerCase()}
                </button>
              )}
              <form
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateStatus(nextStatus);
                }}
              >
                <label htmlFor={`${id}-select`} className="text-[14px] font-semibold">
                  Set status
                </label>
                <select
                  id={`${id}-select`}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as AdminOrderStatus)}
                  className="h-11 rounded-md border border-line bg-white px-3 text-[15px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                >
                  {ADMIN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                      {s === order.status ? " (current)" : ""}
                    </option>
                  ))}
                </select>
                <label htmlFor={`${id}-note`} className="text-[14px] font-semibold">
                  Note <span className="font-normal text-graphite">(optional, staff only)</span>
                </label>
                <textarea
                  id={`${id}-note`}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="rounded-md border border-line px-3 py-2.5 text-[15px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                />
                <button type="submit" className={ghostButton}>
                  Save update
                </button>
              </form>
            </div>
          </section>

          <section aria-labelledby={`${id}-payment`} className={panel}>
            <h2 id={`${id}-payment`} className={panelTitle}>
              Payment
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-5 py-4 text-[15px]">
              <dt className="text-graphite">Status</dt>
              <dd>
                <PaymentBadge status={order.payment.status} />
              </dd>
              <dt className="text-graphite">Method</dt>
              <dd>{order.payment.method}</dd>
              <dt className="text-graphite">Reference</dt>
              <dd className="break-all">{order.payment.reference ?? "None yet"}</dd>
              <dt className="text-graphite">Amount</dt>
              <dd className="font-semibold">{formatCedi(adminTotal(order))}</dd>
            </dl>
            {unpaid && order.status !== "cancelled" && (
              <div className="flex flex-wrap gap-3 border-t border-line px-5 py-4">
                <a
                  href={waLink(order.customer.phone, `Hello ${order.customer.name.split(" ")[0]}, this is EMFARSIS about order ${order.id}. Your payment of ${formatCedi(adminTotal(order))} hasn't come through yet. Could you try again?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${ghostButton} px-4 py-2 text-[14px]`}
                >
                  Send a reminder
                </a>
                <button type="button" onClick={markPaid} className={`${ghostButton} px-4 py-2 text-[14px]`}>
                  Record payment
                </button>
              </div>
            )}
          </section>

          <section aria-labelledby={`${id}-customer`} className={panel}>
            <h2 id={`${id}-customer`} className={panelTitle}>
              Customer
            </h2>
            <div className="flex flex-col gap-1.5 px-5 py-4 text-[15px]">
              <p className="font-semibold">{order.customer.name}</p>
              <a href={`mailto:${order.customer.email}`} className={`break-all ${textLink}`}>
                {order.customer.email}
              </a>
              <a href={`tel:+233${order.customer.phone.replace(/\D/g, "").replace(/^0/, "")}`} className={textLink}>
                {order.customer.phone}
              </a>
              <a href={waLink(order.customer.phone, `Hello ${order.customer.name.split(" ")[0]}, this is EMFARSIS about order ${order.id}.`)} target="_blank" rel="noopener noreferrer" className={textLink}>
                Message on WhatsApp
              </a>
            </div>
          </section>

          <section aria-labelledby={`${id}-fulfilment`} className={panel}>
            <h2 id={`${id}-fulfilment`} className={panelTitle}>
              {order.fulfilment === "pickup" ? "Pickup" : "Delivery"}
            </h2>
            <p className="px-5 py-4 text-[15px] leading-relaxed">
              {order.fulfilment === "pickup" ? "Customer collects from the studio in Accra." : order.address}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
