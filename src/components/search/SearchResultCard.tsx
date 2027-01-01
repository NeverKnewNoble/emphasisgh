import Link from "next/link";
import FavouriteButton from "@/components/favourites/FavouriteButton";
import ProductPicture from "@/components/products/ProductPicture";
import type { SearchResultCardProps } from "@/types/search";
import { formatCedi } from "@/utils/format";

export default function SearchResultCard({ result }: SearchResultCardProps) {
  return (
    <li className="relative min-w-0">
      <Link
        href={result.href}
        className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white outline-none transition-colors hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan"
      >
        <div className="aspect-square overflow-hidden bg-paper">
          <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
            <ProductPicture src={result.image} kind={result.art} color={result.color} sizes="(min-width: 1280px) 16rem, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" />
          </div>
        </div>
        <div className="flex flex-1 flex-col px-4 pt-3 pb-4">
          <h3 className="text-[15px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{result.name}</h3>
          <p className="mt-0.5 truncate text-[13px] text-graphite">{result.groupName}</p>
          <p className="mt-auto pt-3 text-[14px]">
            From <span className="font-semibold">{formatCedi(result.price)}</span>
            <span className="text-graphite"> per {result.unitLabel}</span>
          </p>
        </div>
      </Link>
      <FavouriteButton item={result.favourite} className="absolute top-2.5 right-2.5" />
    </li>
  );
}
