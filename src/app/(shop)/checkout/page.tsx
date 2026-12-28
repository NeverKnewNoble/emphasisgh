import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutView from "@/components/checkout/CheckoutView";
import CheckoutSkeleton from "@/components/skeleton/account/CheckoutSkeleton";
import { getDeliveryOptions } from "@/app/api/_lib/catalog";

export const metadata: Metadata = { title: "Checkout | EMFARSIS" };

export default async function CheckoutPage() {
  const { delivery, rush } = await getDeliveryOptions();
  return (
    <div className="mx-auto w-full max-w-360 px-5 pt-8 pb-24 lg:px-10 lg:pt-12">
      {/* ?buy=now and ?placed= are read from the address, which is only known in the browser */}
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutView delivery={delivery} rush={rush} />
      </Suspense>
    </div>
  );
}
