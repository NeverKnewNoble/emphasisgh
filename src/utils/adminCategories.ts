import type { AdminCategory, AdminCategoryGroup, SectionDraft } from "@/types/admin";
import type { CategoryInput } from "@/types/services";
import { slugify } from "./format";

/* Client-safe helpers for the admin categories page */

export const productTotal = (c: AdminCategory) => c.groups.reduce((s, g) => s + g.productCount, 0);

let nextKey = 0;
export const newSection = (): SectionDraft => ({ key: `new-${nextKey++}`, slug: "", name: "", productCount: 0 });

/* can take another section's products: it stays, and has a name to save it under */
export const canTakeProducts = (s: SectionDraft) => !s.moveTo && !!(s.slug || slugify(s.name)) && !!s.name.trim();

/* The form's rows as the sections to save; empty rows are left out. Each new section gets a slug no
   other row uses, including rows being removed: the server refuses one slug both kept and removed. */
export function toGroups(rows: SectionDraft[]): AdminCategoryGroup[] {
  const taken = new Set(rows.map((s) => s.slug));
  const slugs = new Map<string, string>(); // row key -> slug
  for (const s of rows) {
    const base = slugify(s.name);
    let slug = s.slug || base;
    if (!s.slug && base) {
      for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
      taken.add(slug);
    }
    slugs.set(s.key, slug);
  }
  return rows
    .filter((s) => s.moveTo || s.name.trim())
    .map((s) => ({
      slug: slugs.get(s.key) ?? "",
      name: s.name.trim(),
      productCount: s.productCount,
      ...(s.moveTo && { moveProductsTo: slugs.get(s.moveTo) }),
    }));
}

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
  bannerImage: c.bannerImage ?? null,
  bannerColor: c.bannerColor ?? null, // null, not left out: "Default" has to clear the saved colour
  groups: c.groups.map((g) => ({ slug: g.slug, name: g.name, ...(g.moveProductsTo && { moveProductsTo: g.moveProductsTo }) })),
});

/* list with the item at `from` moved to `to` */
export function moveItem<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
