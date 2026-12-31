"use client";

import { useSiteContent } from "@/hooks/useSiteContent";
import type { ShopGroup } from "@/types/site";
import { itemsIn, liveItems, shopGroups } from "@/utils/readyItems";

/* The Shop page's live products and the groups of sections that have products in them.
   Sections with nothing in them yet are left out, so no tile leads to an empty page. */
export function useShop() {
  const content = useSiteContent();
  const items = liveItems(content.readyItems);
  const groups: ShopGroup[] = shopGroups(content.readySections)
    .map((g) => ({ ...g, sections: g.sections.filter((s) => itemsIn(items, s).length > 0) }))
    .filter((g) => g.sections.length > 0);
  return { items, groups, allSections: content.readySections, shopPage: content.shopPage };
}

/* Where "Shop all {group}" goes: the group's own list, or its row on the Shop page when a
   section already uses the group's web address */
export const groupHref = (group: ShopGroup, sectionSlugs: string[]) =>
  sectionSlugs.includes(group.slug) ? `/ready-made#${group.slug}` : `/ready-made/c/${group.slug}`;
