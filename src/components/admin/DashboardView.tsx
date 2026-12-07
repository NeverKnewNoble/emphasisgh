"use client";

import Link from "next/link";
import EmptyAdminOrders from "@/components/empty-state/admin/EmptyAdminOrders";
import ProductArt from "@/components/products/ProductArt";
import { useAdminPreview, useAdminSession } from "@/hooks/useAdmin";
import type { AdminDashboardProps, AdminOrder } from "@/types/admin";
import { adminTotal, formatDateTime } from "@/utils/adminOrders";
import { formatCedi } from "@/utils/format";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import { PaymentBadge, StatusBadge } from "./Badges";
import PageHeader from "./PageHeader";

function attentionReason(o: AdminOrder) {
  if (o.payment.status === "failed") return "Payment failed. Contact the customer to pay again.";
  if (o.payment.status === "pending") return "Waiting for payment before printing.";
  if (o.status === "new") return "New order. Check the artwork and send a proof.";
  if (o.status === "ready") return o.fulfilment === "pickup" ? "Ready. Waiting for the customer to collect." : "Ready. Book the delivery.";
  return null;
}

export default function DashboardView({ orders: allOrders, productCount, draftCount, categoryCount }: AdminDashboardProps) {
  const session = useAdminSession();
  const preview = useAdminPreview();
  const empty = preview === "empty";
  const orders = empty ? [] : allOrders;

  const figures = [
    { label: "New orders", value: orders.filter((o) => o.status === "new").length, href: "/admin/orders?status=new" },
    { label: "Proof sent", value: orders.filter((o) => o.status === "proof").length, href: "/admin/orders?status=proof" },
    { label: "Printing", value: orders.filter((o) => o.status === "printing").length, href: "/admin/orders?status=printing" },
    { label: "Ready to hand over", value: orders.filter((o) => o.status === "ready").length, href: "/admin/orders?status=ready" },
    {
      label: "Awaiting payment",
      value: orders.filter((o) => (o.payment.status === "pending" || o.payment.status === "failed") && o.status !== "cancelled").length,
      href: "/admin/orders?payment=unpaid",
    },
  ];
  const paid = orders.filter((o) => o.payment.status === "paid").reduce((s, o) => s + adminTotal(o), 0);
  const attention = orders.flatMap((o) => {
    const reason = o.status === "cancelled" || o.status === "completed" ? null : attentionReason(o);
    return reason ? [{ order: o, reason }] : [];
  });
  const recent = [...orders].sort((a, b) => b.placed.localeCompare(a.placed)).slice(0, 5);

  return (
    <>
      <PageHeader
        title={`Welcome back${session ? `, ${session.name.split(" ")[0]}` : ""}`}
        description="What needs doing today across orders and the catalogue."
        actions={
          <Link href="/admin/products/new" className={primaryButton}>
            Add a product
          </Link>
        }
      />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {figures.map((f) => (
          <li key={f.label}>
            <Link href={f.href} className={`group block h-full rounded-md bg-white p-5 ring-1 ring-line transition-shadow hover:ring-ink/30 ${focus}`}>
              <span className="block font-display text-[2rem] leading-none font-semibold tracking-[-0.03em]">{f.value}</span>
              <span className="mt-3 block text-[14px] text-graphite group-hover:text-ink">{f.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="recent-title" className="rounded-md bg-white ring-1 ring-line">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id="recent-title" className="text-[17px] font-bold">
              Recent orders
            </h2>
            {recent.length > 0 && (
              <Link href="/admin/orders" className={`text-[14px] ${textLink}`}>
                All orders
              </Link>
            )}
          </div>
          {recent.length === 0 ? (
            <div className="p-4">
              <EmptyAdminOrders />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className={`grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 hover:bg-paper/70 ${focus}`}>
                    <span aria-hidden className="aspect-square rounded-md bg-paper p-1">
                      <ProductArt kind={o.lines[0].art} color={o.lines[0].color} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold">
                        {o.customer.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-graphite">
                        {o.id}, {formatDateTime(o.placed)}
                        <PaymentBadge status={o.payment.status} />
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-1.5">
                      <span className="text-[15px] font-semibold">{formatCedi(adminTotal(o))}</span>
                      <StatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="attention-title" className="rounded-md bg-white ring-1 ring-line">
            <h2 id="attention-title" className="border-b border-line px-5 py-4 text-[17px] font-bold">
              Needs attention <span className="font-normal text-graphite">({attention.length})</span>
            </h2>
            {attention.length === 0 ? (
              <p className="px-5 py-6 text-[15px] text-graphite">Nothing waiting on you. New orders and payment problems will show up here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {attention.map(({ order, reason }) => (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className={`block px-5 py-3.5 hover:bg-paper/70 ${focus}`}>
                      <span className="block text-[14px] font-semibold">
                        {order.id} <span className="font-normal text-graphite">{order.customer.name}</span>
                      </span>
                      <span className="mt-0.5 block text-[14px] text-ink/80">{reason}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="catalogue-title" className="rounded-md bg-white p-5 ring-1 ring-line">
            <h2 id="catalogue-title" className="text-[17px] font-bold">
              Catalogue
            </h2>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Live", value: empty ? 0 : productCount - draftCount },
                { label: "Drafts", value: empty ? 0 : draftCount },
                { label: "Categories", value: empty ? 0 : categoryCount },
              ].map((s) => (
                <div key={s.label} className="rounded-md bg-paper px-2 py-3">
                  <dd className="text-[22px] font-bold">{s.value}</dd>
                  <dt className="text-[13px] text-graphite">{s.label}</dt>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/admin/products" className={`${ghostButton} px-4 py-2 text-[14px]`}>
                Products
              </Link>
              <Link href="/admin/categories" className={`${ghostButton} px-4 py-2 text-[14px]`}>
                Categories
              </Link>
            </div>
          </section>

          {!empty && (
            <p className="px-1 text-[14px] text-graphite">
              Paid so far: <span className="font-semibold text-ink">{formatCedi(paid)}</span> across {orders.filter((o) => o.payment.status === "paid").length} orders.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
