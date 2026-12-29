import type { Metadata } from "next";
import SaleView from "@/components/promo/SaleView";

export const metadata: Metadata = {
  title: "Promotions | EMFARSIS",
  description: "Promo prices on business cards, flyers, banners, mugs, stickers and more from EMFARSIS.",
};

export default function SalePage() {
  return (
    <div className="bg-white">
      <SaleView />
    </div>
  );
}
