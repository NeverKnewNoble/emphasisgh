"use client";

import Link from "next/link";
import { useSiteContent } from "@/hooks/useSiteContent";
import { formatDate } from "@/utils/format";
import { focus } from "@/utils/ui";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import { DEALS_PHOTO } from "@/utils/sampleData";
import DealCard from "./DealCard";

/* The /sale page: the promotion's title and end date, then every live deal */
export default function SaleView() {
  const { promos, promoPage } = useSiteContent();
  const deals = promos.filter((d) => d.active);

  return (
    <>
      <div className="relative isolate overflow-hidden bg-ink text-white">
        <HeaderPhoto photo={DEALS_PHOTO} />
        <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-20">
          {promoPage.endsOn && (
            <p className="inline-flex rounded-full bg-orange px-3.5 py-1.5 text-[15px] font-bold text-white">Ends {formatDate(promoPage.endsOn)}</p>
          )}
          <h1 className="mt-4 max-w-[18ch] font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
            {promoPage.title}
          </h1>
          {promoPage.intro && <p className="mt-5 max-w-[56ch] text-[18px] leading-relaxed text-white/85">{promoPage.intro}</p>}
        </div>
      </div>

      <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-16">
        {deals.length ? (
          <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {deals.map((d) => (
              <li key={d.id} className="reveal">
                <DealCard deal={d} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto max-w-md py-10 text-center">
            <h2 className="font-display text-[23px] font-bold">No deals right now</h2>
            <p className="mt-2 text-[17px] text-graphite">Check back soon, or browse everything we print.</p>
            <Link href="/shop" className={`mt-6 inline-flex rounded-full bg-ink px-7 py-3.5 text-[16px] font-semibold text-white ${focus}`}>
              Shop all products
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
