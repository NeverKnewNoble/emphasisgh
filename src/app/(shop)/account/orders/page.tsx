import type { Metadata } from "next";
import { Suspense } from "react";
import OrdersSkeleton from "@/components/skeleton/account/OrdersSkeleton";
import OrdersView from "@/components/account/OrdersView";
import { getSiteContent } from "@/app/api/_lib/catalog";

export const metadata: Metadata = { title: "My orders | EMFARSIS" };

/* The orders load in the browser (useQuery under this boundary); the WhatsApp number is cached site content */
export default async function OrdersPage() {
  const { contact } = await getSiteContent();
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersView whatsapp={contact.whatsapp} />
    </Suspense>
  );
}
