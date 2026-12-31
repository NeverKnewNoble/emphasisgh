"use client";

import type { ShopFrameProps } from "@/types/site";
import ShopMenu from "./ShopMenu";
import { useShop } from "./useShop";

/* The Shop page body: the section menu on the left (above on phones) and the content beside it */
export default function ShopFrame({ current, children }: ShopFrameProps) {
  const hasMenu = useShop().groups.length > 0;
  return (
    <div className={`mx-auto max-w-360 px-5 py-8 lg:px-10 lg:py-12 ${hasMenu ? "lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12 xl:gap-16" : ""}`}>
      {hasMenu && (
        <aside className="mb-8 lg:mb-0">
          <ShopMenu current={current} />
        </aside>
      )}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
