"use client";

import EmptyDeals from "@/components/empty-state/EmptyDeals";
import { useSiteContent } from "@/hooks/useSiteContent";
import { wordsOn } from "@/utils/color";
import { formatDate } from "@/utils/format";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import { DEALS_PHOTO } from "@/utils/sampleData";
import DealCard from "./DealCard";

/* The /sale page: the promotion's title and end date, then every live deal */
export default function SaleView() {
  const { promos, promoPage } = useSiteContent();
  const deals = promos.filter((d) => d.active);
  const photo = promoPage.image ? { src: promoPage.image, fit: promoPage.imageFit, position: promoPage.imagePosition } : DEALS_PHOTO;
  /* the admin's background colour; the words turn ink on a light one */
  const fill = promoPage.fillColor;
  const inkWords = !!fill && !wordsOn(fill).light;

  return (
    <>
      <div className={`relative isolate overflow-hidden bg-ink ${inkWords ? "text-ink" : "text-white"}`} style={fill ? { backgroundColor: fill } : undefined}>
        <HeaderPhoto photo={{ ...photo, fill }} />
        <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-20">
          {promoPage.endsOn && (
            <p className="inline-flex rounded-full bg-orange px-3.5 py-1.5 text-[14px] font-bold text-white">Ends {formatDate(promoPage.endsOn)}</p>
          )}
          <h1 className="mt-4 max-w-[18ch] font-display text-[clamp(1.87rem,4.25vw,3.06rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
            {promoPage.title}
          </h1>
          {promoPage.intro && <p className={`mt-5 max-w-[56ch] text-[17px] leading-relaxed ${fill ? "" : "text-white/85"}`}>{promoPage.intro}</p>}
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
          <EmptyDeals />
        )}
      </div>
    </>
  );
}
