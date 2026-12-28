"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useAdminOrderActions } from "@/hooks/useAdminOrders";
import { adminQueries } from "@/queries/admin";
import { errorManager } from "@/services";
import type { AdminOrderDetailProps, AdminOrderStatus, AdminOrderView } from "@/types/admin";
import { ADMIN_STATUSES, formatDateTime, formatDay, isOpen, paymentMethodValue, STATUS_LABELS, waLink } from "@/utils/adminOrders";
import { formatCedi, pluralise } from "@/utils/format";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import { AdminLoadError } from "./AdminLoadState";
import OrderDetailSkeleton from "@/components/skeleton/admin/OrderDetailSkeleton";
import { PaymentBadge, StatusBadge } from "./Badges";
import PageHeader from "./PageHeader";

const panel = "rounded-md bg-white ring-1 ring-line";
const panelTitle = "border-b border-line px-5 py-4 text-[17px] font-bold";

/* The next step in the agreed workflow, offered as a one-click button */
const NEXT: Partial<Record<AdminOrderStatus, AdminOrderStatus>> = { new: "proof", proof: "printing", printing: "ready", ready: "completed" };

/* GET /api/admin/orders/[number]; every change below is saved straight away and answers with the updated order */
export default function OrderDetail({ number }: AdminOrderDetailProps) {
  const { data, error, refetch } = useQuery(adminQueries.orders.detail(number));
  if (data) return <OrderPanel order={data} />;
  if (error)
    return <AdminLoadError error={error} onRetry={() => refetch()} missing={{ back: { href: "/admin/orders", label: "Orders" }, noun: "order" }} />;
  return <OrderDetailSkeleton />;
}

function OrderPanel({ order }: { order: AdminOrderView }) {
  const id = useId();
  const actions = useAdminOrderActions(order.id);
  const [nextStatus, setNextStatus] = useState<AdminOrderStatus>(NEXT[order.status] ?? order.status);
  const [note, setNote] = useState("");
  const [due, setDue] = useState(order.dueOn ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  const [payLink, setPayLink] = useState<string | null>(null);
  const busy =
    actions.changeStatus.isPending || actions.addNote.isPending || actions.recordPayment.isPending || actions.setDueDate.isPending || actions.createPaymentLink.isPending;

  /* runs one save; a toast says what happened, and the red note under the title keeps why the server refused */
  const run = async (save: () => Promise<unknown>, done: () => void, failed: { title: string; retry?: () => void }) => {
    setProblem(null);
    try {
      await save();
      done();
      return true;
    } catch (err) {
      setProblem(errorManager.message(err));
      notify.error(err, failed);
      return false;
    }
  };

  /* one step forward can go back one step (the API allows that for any staff); reopening a
     completed or cancelled order is for the owner only, so those get no Undo */
  const canUndo = (from: AdminOrderStatus, to: AdminOrderStatus) => NEXT[from] === to && to !== "completed";

  const moveTo = (status: AdminOrderStatus, text?: string, undoOf?: AdminOrderStatus) => {
    const from = order.status;
    return run(
      () => actions.changeStatus.mutateAsync({ status, note: text || undefined }),
      () =>
        notify.success(undoOf ? `Order ${order.id} moved back to ${STATUS_LABELS[status].toLowerCase()}` : `Order ${order.id} marked as ${STATUS_LABELS[status].toLowerCase()}`, {
          description: text || undefined,
          undo: !undoOf && canUndo(from, status) ? () => void moveTo(from, undefined, status) : undefined,
        }),
      { title: `Couldn’t update order ${order.id}`, retry: () => void (undoOf ? moveTo(status, text, undoOf) : updateStatus(status, text ?? "")) },
    );
  };

  const updateStatus = async (status: AdminOrderStatus, text = note.trim()) => {
    if (status === order.status && !text) {
      setProblem(null);
      notify.info("Nothing to save", { description: "Choose a different status or add a note." });
      return;
    }
    const ok =
      status === order.status
        ? await run(
            () => actions.addNote.mutateAsync(text),
            () => notify.success("Note added", { description: `Order ${order.id}` }),
            { title: "Couldn’t add the note", retry: () => void updateStatus(status, text) },
          )
        : await moveTo(status, text);
    if (!ok) return;
    setNextStatus(NEXT[status] ?? status);
    setNote("");
  };

  const markPaid = () =>
    run(
      () => actions.recordPayment.mutateAsync({ method: paymentMethodValue(order.payment.method) }),
      () => notify.success("Payment recorded", { description: `Order ${order.id}, ${formatCedi(order.total)}` }),
      { title: "Couldn’t record the payment", retry: () => void markPaid() },
    );

  const saveDue = (value = due) =>
    run(
      () => actions.setDueDate.mutateAsync(value || null),
      () =>
        value
          ? notify.success("Due date set", { description: `Order ${order.id}, due ${formatDay(`${value}T12:00:00Z`)}` })
          : notify.success("Due date cleared", { description: `Order ${order.id}` }),
      { title: "Couldn’t save the due date", retry: () => void saveDue(value) },
    );

  /* Paystack link for the customer, sent through WhatsApp; the tab opens first so the browser doesn't block it */
  const sendPaymentLink = async () => {
    const tab = window.open("", "_blank");
    setProblem(null);
    try {
      const link = await actions.createPaymentLink.mutateAsync(order.customer.email || undefined);
      setPayLink(link.authorizationUrl);
      notify.success("Payment link created", {
        description: "Send it from the WhatsApp tab.",
        action: { label: "Copy link", onClick: () => void navigator.clipboard?.writeText(link.authorizationUrl).then(() => notify.success("Link copied")) },
      });
      if (tab) {
        tab.opener = null;
        tab.location.href = link.whatsappUrl;
      } else window.open(link.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      tab?.close();
      setProblem(errorManager.message(err));
      notify.error(err, { title: "Couldn’t create the payment link", retry: () => void sendPaymentLink() });
    }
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

      {problem && (
        <p role="alert" className="mb-5 rounded-md bg-[#c8102e]/5 px-4 py-3 text-[16px] font-semibold text-[#c8102e]">
          {problem}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {order.customerNote && (
            <div className="rounded-md bg-orange/[0.08] px-5 py-4">
              <p className="text-[14px] font-semibold text-orange">Note from the customer</p>
              <p className="mt-1 text-[16px] leading-relaxed">{order.customerNote}</p>
            </div>
          )}

          <section aria-labelledby={`${id}-items`} className={panel}>
            <h2 id={`${id}-items`} className={panelTitle}>
              Items <span className="font-normal text-graphite">({order.lines.length})</span>
            </h2>
            <ul className="divide-y divide-line">
              {order.lines.map((l, i) => (
                <li key={`${i}-${l.productId}-${l.product}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 px-5 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]">
                  <div aria-hidden className="aspect-square rounded-md bg-paper p-1.5">
                    <ProductArt kind={l.art} color={l.color} />
                  </div>
                  <div className="min-w-0">
                    {l.productId ? (
                      <Link href={`/admin/products/${l.productId}`} className={`text-[16px] font-semibold hover:underline hover:underline-offset-4 ${focus}`}>
                        {l.product}
                      </Link>
                    ) : (
                      <p className="text-[16px] font-semibold">{l.product}</p>
                    )}
                    <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[15px]">
                      {l.options.map((o) => (
                        <div key={o.label} className="contents">
                          <dt className="text-graphite">{o.label}</dt>
                          <dd>{o.value}</dd>
                        </div>
                      ))}
                    </dl>
                    {l.files.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                        {l.files.map((f) => (
                          <li key={f.id}>
                            <a href={f.url} target="_blank" rel="noopener noreferrer" className={`break-all ${textLink}`}>
                              {f.filename}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="col-start-2 text-[15px] sm:col-start-3 sm:text-right">
                    <p className="text-[16px] font-semibold">{formatCedi(l.lineTotal)}</p>
                    <p className="text-graphite">
                      {pluralise(l.quantity, l.unitLabel)} at {formatCedi(l.unitPrice)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-line px-5 py-4 text-[16px]">
              <div className="flex justify-between">
                <dt className="text-graphite">Subtotal</dt>
                <dd>{formatCedi(order.subtotal)}</dd>
              </div>
              {order.rushFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-graphite">Rush</dt>
                  <dd>{formatCedi(order.rushFee)}</dd>
                </div>
              )}
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-graphite">Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt>
                  <dd>−{formatCedi(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-graphite">{order.fulfilment === "pickup" ? "Pickup" : "Delivery"}</dt>
                <dd>{order.delivery ? formatCedi(order.delivery) : "Free"}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-[17px] font-bold">
                <dt>Total</dt>
                <dd>{formatCedi(order.total)}</dd>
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
                    <p className="text-[16px] font-semibold">{STATUS_LABELS[e.status]}</p>
                    <p className="text-[14px] text-graphite">
                      {formatDateTime(e.at)}, by {e.by}
                    </p>
                    {e.note && <p className="mt-1 text-[15px] text-ink/80">{e.note}</p>}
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
                <button type="button" disabled={busy} onClick={() => updateStatus(quickNext, "")} className={`${primaryButton} w-full disabled:opacity-50`}>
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
                <label htmlFor={`${id}-select`} className="text-[15px] font-semibold">
                  Set status
                </label>
                <select
                  id={`${id}-select`}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as AdminOrderStatus)}
                  className="h-11 rounded-md border border-line bg-white px-3 text-[16px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                >
                  {ADMIN_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                      {s === order.status ? " (current)" : ""}
                    </option>
                  ))}
                </select>
                <label htmlFor={`${id}-note`} className="text-[15px] font-semibold">
                  Note <span className="font-normal text-graphite">(optional, staff only)</span>
                </label>
                <textarea
                  id={`${id}-note`}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="rounded-md border border-line px-3 py-2.5 text-[16px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                />
                <button type="submit" disabled={busy} className={`${ghostButton} disabled:opacity-50`}>
                  Save update
                </button>
              </form>
              <form
                className="flex flex-col gap-3 border-t border-line pt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveDue();
                }}
              >
                <label htmlFor={`${id}-due`} className="text-[15px] font-semibold">
                  Due date <span className="font-normal text-graphite">(shown to the customer)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id={`${id}-due`}
                    type="date"
                    value={due}
                    onChange={(e) => setDue(e.target.value)}
                    className="h-11 min-w-0 flex-1 rounded-md border border-line bg-white px-3 text-[16px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
                  />
                  <button type="submit" disabled={busy || due === (order.dueOn ?? "")} className={`${ghostButton} px-4 py-2 text-[15px] disabled:opacity-50`}>
                    Save
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section aria-labelledby={`${id}-payment`} className={panel}>
            <h2 id={`${id}-payment`} className={panelTitle}>
              Payment
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-5 py-4 text-[16px]">
              <dt className="text-graphite">Status</dt>
              <dd>
                <PaymentBadge status={order.payment.status} />
              </dd>
              <dt className="text-graphite">Method</dt>
              <dd>{order.payment.method}</dd>
              <dt className="text-graphite">Reference</dt>
              <dd className="break-all">{order.payment.reference ?? "None yet"}</dd>
              <dt className="text-graphite">Amount</dt>
              <dd className="font-semibold">{formatCedi(order.total)}</dd>
            </dl>
            {unpaid && order.status !== "cancelled" && (
              <div className="flex flex-wrap gap-3 border-t border-line px-5 py-4">
                <button type="button" disabled={busy} onClick={sendPaymentLink} className={`${ghostButton} px-4 py-2 text-[15px] disabled:opacity-50`}>
                  {actions.createPaymentLink.isPending ? "Creating link…" : "Send a payment link"}
                </button>
                <button type="button" disabled={busy} onClick={markPaid} className={`${ghostButton} px-4 py-2 text-[15px] disabled:opacity-50`}>
                  Record payment
                </button>
                {payLink && (
                  <p className="w-full text-[14px] text-graphite">
                    Link:{" "}
                    <a href={payLink} target="_blank" rel="noopener noreferrer" className={`break-all ${textLink}`}>
                      {payLink}
                    </a>
                  </p>
                )}
              </div>
            )}
          </section>

          <section aria-labelledby={`${id}-customer`} className={panel}>
            <h2 id={`${id}-customer`} className={panelTitle}>
              Customer
            </h2>
            <div className="flex flex-col gap-1.5 px-5 py-4 text-[16px]">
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
            <p className="px-5 py-4 text-[16px] leading-relaxed">
              {order.fulfilment === "pickup" ? "Customer collects from the studio in Accra." : order.address}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
