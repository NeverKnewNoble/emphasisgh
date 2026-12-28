import type { Metadata } from "next";
import { Suspense } from "react";
import OrderDetail from "@/components/admin/OrderDetail";
import OrderDetailSkeleton from "@/components/skeleton/admin/OrderDetailSkeleton";
import type { AdminOrderContentProps } from "@/types/admin";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${id}` };
}

/* Renders on request; the order itself loads in the browser (id = order number) */
export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderContent params={params} />
    </Suspense>
  );
}

async function OrderContent({ params }: AdminOrderContentProps) {
  const { id } = await params;
  return <OrderDetail key={id} number={id} />;
}
