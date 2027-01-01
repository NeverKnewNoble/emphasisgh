"use client";

import Link from "next/link";
import EmptyFavourites from "@/components/empty-state/EmptyFavourites";
import ProductPicture from "@/components/products/ProductPicture";
import { useFavourites, useFavouriteActions } from "@/hooks/useFavourites";
import { useSession } from "@/hooks/useSession";
import { isApiError } from "@/services";
import type { FavouriteCardProps } from "@/types/favourites";
import { formatCedi, pluralise } from "@/utils/format";
import { notify } from "@/utils/toast";
import FavouritesSkeleton from "@/components/skeleton/account/FavouritesSkeleton";
import FavouriteButton from "./FavouriteButton";

const focus = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

function FavouriteCard({ item }: FavouriteCardProps) {
  const { remove, toggle } = useFavouriteActions();

  /* "Remove", with "Undo" on the toast to save it again */
  const onRemove = async () => {
    try {
      await remove(item.id);
    } catch (err) {
      notify.error(err, {
        title: "Couldn’t remove from favourites",
        retry: isApiError(err) && err.retryable ? () => void onRemove() : undefined,
      });
      return;
    }
    notify.success("Removed from favourites", {
      description: item.name,
      undo: () =>
        void toggle(item).catch((err: unknown) => notify.error(err, { title: "Couldn’t save it again", retry: () => void toggle(item) })),
    });
  };

  return (
    <li className="relative flex flex-col">
      <Link href={item.href} className={`group block rounded-md ${focus}`}>
        <div className="aspect-square overflow-hidden rounded-md border border-line bg-paper transition-colors group-hover:border-ink/30">
          <ProductPicture src={item.image} kind={item.art} color={item.color} sizes="(min-width: 1280px) 20rem, (min-width: 768px) 33vw, (min-width: 420px) 50vw, 100vw" />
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
          onClick={() => void onRemove()}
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
  const signedIn = !!useSession().user;

  if (items === null) return <FavouritesSkeleton />;

  if (items.length === 0) return <EmptyFavourites signedIn={signedIn} />;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-[clamp(1.53rem,2.55vw,2.04rem)] font-semibold tracking-[-0.02em]">
            Favourites <span className="text-graphite">({pluralise(items.length, "product")})</span>
          </h1>
          <p className="mt-2 text-[15px] text-graphite">
            {signedIn ? "Saved to your account." : "Saved on this device. Sign in to keep them when you switch phones or computers."}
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
