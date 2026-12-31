"use client";

import HeaderPhoto from "@/components/ui/HeaderPhoto";
import { READY_MADE_PHOTO } from "@/utils/sampleData";
import { useShop } from "./useShop";

/* The Shop page banner: the admin's picture, heading and intro (site setting "shop_page"), kept short */
export default function ShopBanner() {
  const { shopPage } = useShop();
  const photo = shopPage.image ? { src: shopPage.image } : READY_MADE_PHOTO;
  return (
    <div className="relative isolate overflow-hidden bg-ink text-white">
      <HeaderPhoto photo={photo} />
      <div className="mx-auto max-w-360 px-5 py-10 lg:px-10 lg:py-14">
        <h1 className="max-w-[18ch] font-display text-[clamp(1.87rem,4.25vw,3.06rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
          {shopPage.title || "Shop"}
        </h1>
        {shopPage.intro && <p className="mt-4 max-w-[56ch] text-[17px] leading-relaxed text-white/85">{shopPage.intro}</p>}
      </div>
    </div>
  );
}
