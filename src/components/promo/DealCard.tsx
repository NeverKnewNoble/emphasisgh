import Link from "next/link";
import ProductArt from "@/components/products/ProductArt";
import type { PromoDeal } from "@/types/site";
import { formatCedi } from "@/utils/format";
import { dealLabel } from "@/utils/siteContent";

/* A deal tile: picture, name, was/now price, what it buys and the offer */
export default function DealCard({ deal }: { deal: PromoDeal }) {
  const label = dealLabel(deal);
  return (
    <Link
      href={deal.href}
      className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
    >
      <div className="relative aspect-square overflow-hidden rounded-md bg-cyan bg-[radial-gradient(circle_at_50%_35%,#3dbdf9,#07aaf7_45%,#0590d2)]">
        {deal.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
          <img src={deal.image} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none" />
        ) : (
          <div className="h-full w-full p-[6%] transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
            <ProductArt kind={deal.art} color={deal.color} />
          </div>
        )}
        {label && <span className="absolute top-3 left-3 rounded-full bg-orange px-3 py-1 text-[13px] font-bold text-white">{label}</span>}
      </div>
      <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">{deal.name}</h3>
      <p className="mt-1.5 text-[16px]">
        {deal.was !== undefined && deal.was > deal.now && (
          <>
            <span className="sr-only">Was </span>
            <s className="text-graphite">{formatCedi(deal.was)}</s> <span className="sr-only">now </span>
          </>
        )}
        <span className="font-semibold">{formatCedi(deal.now)}</span>
      </p>
      {deal.unit && <p className="mt-0.5 text-[14px] text-graphite">{deal.unit}</p>}
    </Link>
  );
}
