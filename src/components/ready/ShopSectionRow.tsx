"use client";

import Link from "next/link";
import Carousel from "@/components/home/Carousel";
import ProductArt from "@/components/products/ProductArt";
import type { ShopSectionRowProps, ShopSectionTileProps } from "@/types/site";
import { sectionArt } from "@/utils/readyItems";
import { groupHref, useShop } from "./useShop";

/* One group on the Shop page, e.g. "Clothing": its heading and a sideways row of section tiles */
export default function ShopSectionRow({ group, items }: ShopSectionRowProps) {
  const { allSections } = useShop();
  const titleId = `shop-group-${group.slug}`;
  return (
    <section id={group.slug} aria-labelledby={titleId} className="scroll-mt-40">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={titleId} className="font-display text-[clamp(1.4rem,2.4vw,1.9rem)] font-bold leading-[1.1] tracking-[-0.02em]">
          {group.name}
        </h2>
        <Link
          href={groupHref(group, allSections.map((s) => s.slug))}
          className="text-[15px] font-semibold text-cyan-ink underline-offset-4 outline-none hover:underline focus-visible:underline"
        >
          Shop all {group.name.toLowerCase()}
        </Link>
      </div>
      <Carousel labelledBy={titleId} itemsLabel={group.name.toLowerCase()} inset={false} arrowTop="clamp(4.5rem, 8vw, 6.5rem)">
        {group.sections.map((s) => (
          <li key={s.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] md:w-[23%] xl:w-[calc((100%-4*1.25rem)/5)]">
            <ShopSectionTile section={s} items={items} />
          </li>
        ))}
      </Carousel>
    </section>
  );
}

/* A section tile: its picture (or its products' photo or drawing) and its name */
export function ShopSectionTile({ section, items }: ShopSectionTileProps) {
  const art = sectionArt(section, items);
  return (
    <Link
      href={`/ready-made/c/${section.slug}`}
      className="group flex h-full flex-col rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan"
    >
      <div className="aspect-square overflow-hidden rounded-md bg-paper">
        {art.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
          <img
            src={art.image}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="h-full w-full p-[12%] transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
            <ProductArt kind={art.art!} color={art.color} />
          </div>
        )}
      </div>
      <span className="mt-3 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{section.name}</span>
    </Link>
  );
}
