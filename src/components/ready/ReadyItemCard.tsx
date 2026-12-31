import Link from "next/link";
import ProductArt from "@/components/products/ProductArt";
import type { ReadyItemCardProps } from "@/types/site";
import { formatCedi } from "@/utils/format";
import { hasSizePrices, isSoldOut } from "@/utils/readyItems";
import ColorDots from "./ColorDots";

/* A ready-made product tile: main photo, name, the colours it comes in and price */
export default function ReadyItemCard({ item }: ReadyItemCardProps) {
  const soldOut = isSoldOut(item);
  const photo = item.images[0] ?? item.colors.find((c) => c.image)?.image;
  return (
    <Link
      href={`/ready-made/${item.slug}`}
      className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
    >
      <div className="relative aspect-square overflow-hidden rounded-md bg-paper">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
          <img
            src={photo}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div className="h-full w-full p-[10%] transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
            <ProductArt kind={item.art} color={item.color ?? item.colors[0]?.hex} />
          </div>
        )}
        {soldOut ? (
          <span className="absolute top-3 left-3 rounded-full bg-ink px-3 py-1 text-[13px] font-bold text-white">Sold out</span>
        ) : (
          item.was !== undefined &&
          item.was > item.price && (
            <span className="absolute top-3 left-3 rounded-full bg-orange px-3 py-1 text-[13px] font-bold text-white">
              {Math.round((1 - item.price / item.was) * 100)}% off
            </span>
          )
        )}
      </div>
      {item.tag && <p className="mt-4 text-[13px] font-semibold text-cyan-ink">{item.tag}</p>}
      <h3 className={`${item.tag ? "mt-1" : "mt-4"} text-[17px] font-semibold tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4`}>{item.name}</h3>
      <ColorDots colors={item.colors} />
      <p className="mt-1.5 text-[16px]">
        {item.was !== undefined && item.was > item.price && (
          <>
            <span className="sr-only">Was </span>
            <s className="text-graphite">{formatCedi(item.was)}</s> <span className="sr-only">now </span>
          </>
        )}
        <span className="font-semibold">
          {hasSizePrices(item) && "From "}
          {formatCedi(item.price)}
        </span>
      </p>
      {item.stockNote && !soldOut && <p className="mt-0.5 text-[14px] text-graphite">{item.stockNote}</p>}
    </Link>
  );
}
