"use client";

import Link from "next/link";
import EmptyState from "@/components/empty-state/EmptyState";
import { BoxArt } from "@/components/empty-state/illustrations";
import type { ReadySectionViewProps } from "@/types/site";
import { pluralise } from "@/utils/format";
import { itemsIn, shopGroups } from "@/utils/readyItems";
import { focus, primaryButton } from "@/utils/ui";
import ReadyItemCard from "./ReadyItemCard";
import ShopFrame from "./ShopFrame";
import { groupHref, useShop } from "./useShop";

const crumb = `rounded-sm hover:text-ink hover:underline ${focus}`;

/* /ready-made/c/[section]: the products of one Shop section (e.g. T-shirts), or of a whole group
   ("Shop all clothing"), with the Shop menu beside them */
export default function ReadySectionView({ slug }: ReadySectionViewProps) {
  const { items, allSections } = useShop();
  const section = allSections.find((s) => s.slug === slug);
  const group = section ? undefined : shopGroups(allSections).find((g) => g.slug === slug);
  const parent = section && shopGroups(allSections).find((g) => g.sections.some((s) => s.id === section.id));
  const slugs = allSections.map((s) => s.slug);

  const title = section?.name ?? group?.name ?? "Shop";
  const shown = section ? itemsIn(items, section) : group ? items.filter((i) => group.sections.some((s) => s.id === i.sectionId)) : [];

  return (
    <ShopFrame current={slug}>
      <nav aria-label="Breadcrumb" className="mb-5 text-[14px] text-graphite">
        <Link href="/ready-made" className={crumb}>
          Shop
        </Link>
        {parent && (
          <>
            <span aria-hidden> › </span>
            <Link href={groupHref(parent, slugs)} className={crumb}>
              {parent.name}
            </Link>
          </>
        )}
        <span aria-hidden> › </span>
        <span aria-current="page" className="text-ink">
          {title}
        </span>
      </nav>

      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="font-display text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.05] tracking-[-0.02em] text-balance">{title}</h1>
        {shown.length > 0 && <p className="text-[15px] text-graphite">{pluralise(shown.length, "product")}</p>}
      </div>

      {shown.length ? (
        <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {shown.map((item) => (
            <li key={item.id}>
              <ReadyItemCard item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          as="h2"
          art={<BoxArt />}
          title={section || group ? `Nothing in ${title.toLowerCase()} yet` : "This section isn’t available"}
          body={section || group ? "New products are on the way. Have a look at the rest of the shop." : "It may have been taken down."}
          actions={
            <Link href="/ready-made" className={primaryButton}>
              See everything in the shop
            </Link>
          }
        />
      )}
    </ShopFrame>
  );
}
