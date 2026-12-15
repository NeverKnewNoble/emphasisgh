"use client";

import Link from "next/link";
import DealCard from "@/components/promo/DealCard";
import { useSiteContent } from "@/hooks/useSiteContent";
import Carousel from "./Carousel";

/* Home page "on sale" row: the live deals from the admin Promotions page */
export default function Bestsellers() {
  const deals = useSiteContent().promos.filter((d) => d.active);
  if (!deals.length) return null;

  return (
    <section aria-labelledby="bestsellers-title" className="bg-white pb-20 sm:pb-24">
      <div className="reveal mx-auto max-w-360">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 px-5 lg:px-10">
          <h2 id="bestsellers-title" className="font-display text-[clamp(1.9rem,3.5vw,2.8rem)] font-bold leading-[1.1] tracking-[-0.03em]">
            Bestsellers on sale
          </h2>
          <Link href="/sale" className="text-[16px] font-semibold text-cyan-ink underline-offset-4 hover:underline focus-visible:underline outline-none">
            Shop all sale
          </Link>
        </div>

        <Carousel labelledBy="bestsellers-title" itemsLabel="bestsellers">
          {deals.map((d) => (
            <li key={d.id} className="w-[72%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc((100%-5*1.25rem)/5.4)]">
              <DealCard deal={d} />
            </li>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
