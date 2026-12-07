import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import OrderDetail from "@/components/admin/OrderDetail";
import type { AdminOrderContentProps } from "@/types/admin";
import { adminOrders, getAdminOrder } from "@/utils/admin";

export function generateStaticParams() {
  return adminOrders().map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${id}` };
}

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<div aria-busy="true" aria-label="Loading order" className="h-96 animate-pulse rounded-md bg-white motion-reduce:animate-none" />}>
      <OrderContent params={params} />
    </Suspense>
  );
}

async function OrderContent({ params }: AdminOrderContentProps) {
  const { id } = await params;
  const order = getAdminOrder(id);
  if (!order) notFound();
  return <OrderDetail order={order} />;
}
