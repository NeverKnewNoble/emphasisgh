import "server-only";
import { revalidateTag } from "next/cache";
import type { Tag } from "@/types/api/cache";

/* Cache tags for public reads ("use cache" + cacheTag). Admin writes call invalidate(). */
export const TAGS = {
  catalog: "catalog", // categories, groups, products, variations (menu, category/product pages, search)
  site: "site-content", // hero slides, contact, socials, deals, promo page, training, photo defaults
  ready: "ready-items",
  delivery: "delivery", // delivery options and rush order
} as const;

/* expire: 0 = the next visit reads the saved data. With "max" it would still get the old page,
   which looks to the admin as if nothing was saved. */
export const invalidate = (...tags: Tag[]) => tags.forEach((t) => revalidateTag(t, { expire: 0 }));
