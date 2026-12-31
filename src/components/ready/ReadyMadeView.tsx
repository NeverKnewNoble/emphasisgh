"use client";

import EmptyReadyMade from "@/components/empty-state/EmptyReadyMade";
import Carousel from "@/components/home/Carousel";
import ReadyItemCard from "./ReadyItemCard";
import ShopBanner from "./ShopBanner";
import ShopFrame from "./ShopFrame";
import ShopSectionRow from "./ShopSectionRow";
import { useShop } from "./useShop";

const heading = "font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-bold leading-[1.1] tracking-[-0.02em]";

/* The /ready-made Shop page, laid out like Vistaprint's Clothing & Bags page: the banner, the
   section menu on the left, a row of section tiles per group, the featured products, then
   every product (so items without a section are never hidden) */
export default function ReadyMadeView() {
  const { items, groups } = useShop();
  const featured = items.filter((i) => i.featured);

  return (
    <>
      <ShopBanner />
      <ShopFrame>
        {items.length ? (
          <div className="flex flex-col gap-14 lg:gap-16">
            {groups.map((g) => (
              <ShopSectionRow key={g.slug} group={g} items={items} />
            ))}

            {featured.length > 0 && (
              <section aria-labelledby="shop-featured-title">
                <h2 id="shop-featured-title" className={`mb-5 ${heading}`}>
                  Featured
                </h2>
                <Carousel labelledBy="shop-featured-title" itemsLabel="featured products" inset={false}>
                  {featured.map((item) => (
                    <li key={item.id} className="w-[60%] shrink-0 snap-start sm:w-[38%] md:w-[30%] xl:w-[calc((100%-3*1.25rem)/4)]">
                      <ReadyItemCard item={item} />
                    </li>
                  ))}
                </Carousel>
              </section>
            )}

            <section aria-labelledby="shop-all-title">
              <h2 id="shop-all-title" className={`mb-6 ${heading}`}>
                All products
              </h2>
              <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {items.map((item) => (
                  <li key={item.id}>
                    <ReadyItemCard item={item} />
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <EmptyReadyMade />
        )}
      </ShopFrame>
    </>
  );
}
