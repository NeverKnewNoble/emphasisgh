import type { Metadata } from "next";
import { Suspense } from "react";
import DesignsSkeleton from "@/components/skeleton/account/DesignsSkeleton";
import DesignsView from "@/components/account/DesignsView";
import { getSiteContent } from "@/app/api/_lib/catalog";

export const metadata: Metadata = { title: "Saved designs | EMFARSIS" };

/* The designs load in the browser (useQuery under this boundary); the WhatsApp number is cached site content */
export default async function DesignsPage() {
  const { contact } = await getSiteContent();
  return (
    <Suspense fallback={<DesignsSkeleton />}>
      <DesignsView whatsapp={contact.whatsapp} />
    </Suspense>
  );
}
