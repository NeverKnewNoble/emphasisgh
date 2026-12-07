"use client";

import Link from "next/link";
import EmptyFavourites from "@/components/empty-state/EmptyFavourites";
import ProductArt from "@/components/products/ProductArt";
import { useFavourites } from "@/hooks/useFavourites";
import { useSession } from "@/hooks/useSession";
import type { FavouriteCardProps } from "@/types/favourites";
import { removeFavourite } from "@/utils/favourites";
import { formatCedi, pluralise } from "@/utils/format";
import FavouriteButton from "./FavouriteButton";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

function FavouriteCard({ item }: FavouriteCardProps) {
  return (
    <li className="relative flex flex-col">
      <Link href={item.href} className={`group block rounded-md ${focus}`}>
        <div className="aspect-square overflow-hidden rounded-md border border-line bg-paper p-[10%] transition-colors group-hover:border-ink/30">
          <ProductArt kind={item.art} color={item.color} />
        </div>
        <p className="mt-4 text-[13px] text-graphite">{item.categoryName}</p>
        <h2 className="mt-0.5 text-[16px] font-semibold group-hover:underline group-hover:underline-offset-4">{item.name}</h2>
        <p className="mt-1 text-[15px] text-graphite">From {formatCedi(item.price)} each</p>
      </Link>
      <FavouriteButton item={item} className="absolute top-3 right-3" />
      <div className="mt-4 flex items-center gap-4">
        <Link
          href={item.href}
          className={`inline-flex rounded-full bg-orange px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#e65c00] ${focus}`}
        >
          Choose options
        </Link>
        <button
          type="button"
          onClick={() => removeFavourite(item.id)}
          className={`rounded-sm text-[14px] font-semibold text-graphite underline underline-offset-4 hover:text-ink ${focus}`}
        >
          Remove
        </button>
      </div>
    </li>
  );
}

export default function FavouritesView() {
  const items = useFavourites();
  const session = useSession();

  if (items === null) {
    return (
      <div aria-busy="true" aria-label="Loading your favourites" className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
        ))}
      </div>
    );
  }

  if (items.length === 0) return <EmptyFavourites signedIn={!!session} />;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-[-0.035em]">
            Favourites <span className="text-graphite">({pluralise(items.length, "product")})</span>
          </h1>
          <p className="mt-2 text-[15px] text-graphite">
            {session ? "Saved on this device." : "Saved on this device. Sign in to keep them when you switch phones or computers."}
          </p>
        </div>
        <Link href="/shop" className={`rounded-sm text-[15px] font-semibold text-cyan-ink underline-offset-4 hover:underline ${focus}`}>
          Keep browsing
        </Link>
      </div>
      <ul className="mt-8 grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <FavouriteCard key={item.id} item={item} />
        ))}
      </ul>
    </>
  );
}
