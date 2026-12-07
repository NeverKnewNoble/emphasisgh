"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import EmptyAdminOrders from "@/components/empty-state/admin/EmptyAdminOrders";
import NoResults from "@/components/empty-state/admin/NoResults";
import { useAdminPreview } from "@/hooks/useAdmin";
import type { AdminOrderStatus, AdminOrdersViewProps } from "@/types/admin";
import { ADMIN_STATUSES, adminTotal, formatDateTime, itemCount, STATUS_LABELS } from "@/utils/adminOrders";
import { formatCedi, pluralise } from "@/utils/format";
import { focus } from "@/utils/ui";
import { PaymentBadge, StatusBadge } from "./Badges";
import PageHeader from "./PageHeader";

type PaymentFilter = "all" | "paid" | "unpaid" | "refunded";

const fieldClass =
  "h-11 rounded-md border border-line bg-white px-3 text-[15px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

export default function OrdersView({ orders: allOrders }: AdminOrdersViewProps) {
  const params = useSearchParams();
  const preview = useAdminPreview();
  const initialStatus = params.get("status");
  const initialPayment = params.get("payment");
  const [status, setStatus] = useState<AdminOrderStatus | "all">(
    ADMIN_STATUSES.includes(initialStatus as AdminOrderStatus) ? (initialStatus as AdminOrderStatus) : "all",
  );
  const [payment, setPayment] = useState<PaymentFilter>(initialPayment === "unpaid" ? "unpaid" : "all");
  const [query, setQuery] = useState("");

  const orders = preview === "empty" ? [] : [...allOrders].sort((a, b) => b.placed.localeCompare(a.placed));
  const q = query.trim().toLowerCase();
  const shown = orders.filter(
    (o) =>
      (status === "all" || o.status === status) &&
      (payment === "all" ||
        (payment === "paid" && o.payment.status === "paid") ||
        (payment === "unpaid" && (o.payment.status === "pending" || o.payment.status === "failed")) ||
        (payment === "refunded" && o.payment.status === "refunded")) &&
      (!q || o.id.toLowerCase().includes(q) || o.customer.name.toLowerCase().includes(q) || o.customer.phone.replace(/\s/g, "").includes(q.replace(/\s/g, ""))),
  );
  const clear = () => {
    setStatus("all");
    setPayment("all");
    setQuery("");
  };

  return (
    <>
      <PageHeader title="Orders" description="Every order placed in the shop, with its payment and where it is in the studio." />

      {orders.length === 0 ? (
        <EmptyAdminOrders />
      ) : (
        <>
          <div role="group" aria-label="Filter by status" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
            {(["all", ...ADMIN_STATUSES] as const).map((s) => {
              const count = s === "all" ? orders.length : orders.filter((o) => o.status === s).length;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={status === s}
                  onClick={() => setStatus(s)}
                  className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold whitespace-nowrap transition-colors ${focus} ${
                    status === s ? "bg-ink text-white" : "bg-white text-ink/80 ring-1 ring-line hover:ring-ink/30"
                  }`}
                >
                  {s === "all" ? "All" : STATUS_LABELS[s]} <span className={status === s ? "text-white/60" : "text-graphite"}>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <div className="relative min-w-0 flex-1 basis-64">
              <label htmlFor="order-search" className="sr-only">
                Search orders
              </label>
              <input
                id="order-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by order number, customer or phone"
                className={`${fieldClass} w-full pl-10`}
              />
              <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-graphite" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </div>
            <label className="sr-only" htmlFor="payment-filter">
              Payment
            </label>
            <select id="payment-filter" value={payment} onChange={(e) => setPayment(e.target.value as PaymentFilter)} className={fieldClass}>
              <option value="all">All payments</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Awaiting or failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          <p className="mt-5 mb-3 text-[14px] text-graphite" aria-live="polite">
            Showing {pluralise(shown.length, "order")}
          </p>

          {shown.length === 0 ? (
            <NoResults what="orders" onClear={clear} />
          ) : (
            <>
              {/* Table on wide screens */}
              <div className="hidden overflow-hidden rounded-md bg-white ring-1 ring-line md:block">
                <table className="w-full text-left text-[14px]">
                  <thead className="border-b border-line bg-paper/60 text-[13px] text-graphite">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-semibold">Order</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Customer</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Items</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Payment</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                      <th scope="col" className="px-5 py-3 text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {shown.map((o) => (
                      <tr key={o.id} className="relative hover:bg-paper/60">
                        <td className="px-5 py-3.5">
                          <Link href={`/admin/orders/${o.id}`} className={`font-semibold after:absolute after:inset-0 hover:underline hover:underline-offset-4 ${focus}`}>
                            {o.id}
                          </Link>
                          <span className="block text-[13px] text-graphite">{formatDateTime(o.placed)}</span>
                        </td>
                        <td className="px-3 py-3.5">
                          <span className="block font-medium">{o.customer.name}</span>
                          <span className="block text-[13px] text-graphite">{o.fulfilment === "pickup" ? "Pickup" : "Delivery"}</span>
                        </td>
                        <td className="max-w-[16rem] px-3 py-3.5">
                          <span className="block truncate">{o.lines.map((l) => l.product).join(", ")}</span>
                          <span className="block text-[13px] text-graphite">{pluralise(itemCount(o), "item")}</span>
                        </td>
                        <td className="px-3 py-3.5">
                          <PaymentBadge status={o.payment.status} />
                        </td>
                        <td className="px-3 py-3.5">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold">{formatCedi(adminTotal(o))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cards on small screens */}
              <ul className="flex flex-col gap-3 md:hidden">
                {shown.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className={`block rounded-md bg-white p-4 ring-1 ring-line ${focus}`}>
                      <span className="flex items-start justify-between gap-3">
                        <span>
                          <span className="block text-[15px] font-semibold">{o.id}</span>
                          <span className="block text-[13px] text-graphite">
                            {o.customer.name}, {formatDateTime(o.placed)}
                          </span>
                        </span>
                        <StatusBadge status={o.status} />
                      </span>
                      <span className="mt-3 flex items-center justify-between">
                        <PaymentBadge status={o.payment.status} />
                        <span className="text-[15px] font-semibold">{formatCedi(adminTotal(o))}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </>
  );
}
