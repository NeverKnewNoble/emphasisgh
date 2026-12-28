import "server-only";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { categories, categoryGroups, products } from "@/db/schema";

/* published products whose name, group or category matches any of the terms */
export async function searchProducts(
  terms: string[],
  { categorySlug, limit = 60 }: { categorySlug?: string; limit?: number } = {},
  tx: Tx = db,
) {
  const words = terms.map((t) => t.trim()).filter(Boolean);
  if (!words.length) return [];

  const like = (t: string) =>
    or(ilike(products.name, `%${t}%`), ilike(categoryGroups.name, `%${t}%`), ilike(categories.name, `%${t}%`));
  const score = sql<number>`greatest(${sql.join(
    words.map((t) => sql`similarity(${products.name}, ${t})`),
    sql`, `,
  )})`.mapWith(Number);

  return tx
    .select({
      id: products.id,
      code: products.code,
      slug: products.slug,
      name: products.name,
      art: products.art,
      color: products.color,
      unitPrice: products.unitPrice,
      unitLabel: products.unitLabel,
      categorySlug: categories.slug,
      categoryName: categories.name,
      groupName: categoryGroups.name,
      score,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(categoryGroups, eq(categoryGroups.id, products.groupId))
    .where(
      and(
        eq(products.status, "published"),
        eq(categories.visible, true),
        categorySlug ? eq(categories.slug, categorySlug) : undefined,
        or(...words.map(like)),
      ),
    )
    .orderBy(desc(score))
    .limit(limit);
}

/* "Did you mean": nearest product names when nothing matches */
export const nearestProductNames = (q: string, limit = 3, tx: Tx = db) =>
  tx
    .select({ name: products.name })
    .from(products)
    .where(and(eq(products.status, "published"), sql`similarity(${products.name}, ${q}) > 0.2`))
    .orderBy(desc(sql`similarity(${products.name}, ${q})`))
    .limit(limit);
