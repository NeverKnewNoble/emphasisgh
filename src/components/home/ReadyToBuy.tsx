"use client";

import Link from "next/link";
import ReadyItemCard from "@/components/ready/ReadyItemCard";
import { useSiteContent } from "@/hooks/useSiteContent";
import { liveItems } from "@/utils/readyItems";
import Carousel from "./Carousel";

/* Home page "Ready to buy" row: featured products from the admin "Products for sale" page */
export default function ReadyToBuy() {
  const items = liveItems(useSiteContent().readyItems).filter((i) => i.featured);
  if (!items.length) return null;

  return (
    <section aria-labelledby="ready-title" className="bg-white pb-20 sm:pb-24">
      <div className="reveal mx-auto max-w-360">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 px-5 lg:px-10">
          <h2 id="ready-title" className="font-display text-[clamp(1.9rem,3.5vw,2.8rem)] font-bold leading-[1.1] tracking-[-0.02em]">
            Ready to buy
          </h2>
          <Link href="/ready-made" className="text-[16px] font-semibold text-cyan-ink underline-offset-4 hover:underline focus-visible:underline outline-none">
            Shop ready-made
          </Link>
        </div>

        <Carousel labelledBy="ready-title" itemsLabel="ready-made products">
          {items.map((item) => (
            <li key={item.id} className="w-[72%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc((100%-3*1.25rem)/4)]">
              <ReadyItemCard item={item} />
            </li>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
