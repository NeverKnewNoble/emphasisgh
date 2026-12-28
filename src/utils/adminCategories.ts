import type { AdminCategory, SectionDraft } from "@/types/admin";
import type { CategoryInput } from "@/types/services";

/* Client-safe helpers for the admin categories page */

export const productTotal = (c: AdminCategory) => c.groups.reduce((s, g) => s + g.productCount, 0);

let nextKey = 0;
export const newSection = (): SectionDraft => ({ key: `new-${nextKey++}`, slug: "", name: "", productCount: 0 });

/* what CategoryForm saves, as the body of POST /api/admin/categories or PATCH …/[slug].
   isNew: a new category sends an empty slug so the server makes it from the name. */
export const toCategoryInput = (c: AdminCategory, isNew: boolean): CategoryInput => ({
  name: c.name,
  slug: isNew ? "" : c.slug,
  intro: c.intro,
  art: c.art,
  ...(c.color && { color: c.color }),
  tone: c.tone,
  visible: c.visible,
  image: c.image ?? null,
  groups: c.groups.map((g) => ({ slug: g.slug, name: g.name })),
});

/* list with the item at `from` moved to `to` */
export function moveItem<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
