import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutView from "@/components/checkout/CheckoutView";
import { DELIVERY_OPTIONS, RUSH_ORDER } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Checkout | EMFARSIS" };

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-360 px-5 pt-8 pb-24 lg:px-10 lg:pt-12">
      {/* the "Buy now" flag is read from the address, which is only known in the browser */}
      <Suspense fallback={<div aria-busy="true" aria-label="Loading checkout" className="h-96 rounded-md bg-paper" />}>
        <CheckoutView delivery={DELIVERY_OPTIONS} rush={RUSH_ORDER} />
      </Suspense>
    </div>
  );
}
