import type { Metadata } from "next";
import { Suspense } from "react";
import OrdersView from "@/components/admin/OrdersView";
import { adminOrders } from "@/utils/admin";

export const metadata: Metadata = { title: "Orders" };

/* OrdersView reads ?status= and ?payment= filters, so it sits behind Suspense */
export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div aria-busy="true" aria-label="Loading orders" className="h-96 animate-pulse rounded-md bg-white motion-reduce:animate-none" />}>
      <OrdersView orders={adminOrders()} />
    </Suspense>
  );
}
