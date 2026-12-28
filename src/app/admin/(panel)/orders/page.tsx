import type { Metadata } from "next";
import { Suspense } from "react";
import OrdersView from "@/components/admin/OrdersView";
import OrdersTableSkeleton from "@/components/skeleton/admin/OrdersTableSkeleton";

export const metadata: Metadata = { title: "Orders" };

/* OrdersView reads ?status= and ?payment= filters, so it sits behind Suspense; the orders load in the browser */
export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<OrdersTableSkeleton withHeader />}>
      <OrdersView />
    </Suspense>
  );
}
