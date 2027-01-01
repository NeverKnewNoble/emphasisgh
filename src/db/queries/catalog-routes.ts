import "server-only";
import { and, asc, eq, inArray, or, sql, type SQLWrapper } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { categories, categoryGroups, productImages, products, savedDesigns } from "@/db/schema";

/* Extra reads for the public catalogue / account routes (src/app/api/catalog, search, account/favourites). */

/* menu: visible categories, their groups, and each group's published products (slug + name only) */
export const listMenuCategories = (tx: Tx = db) =>
  tx.query.categories.findMany({
    where: eq(categories.visible, true),
    orderBy: asc(categories.position),
    columns: { slug: true, name: true, title: true, art: true, color: true, image: true, imagePosition: true, highlights: true },
    with: {
      groups: {
        orderBy: asc(categoryGroups.position),
        columns: { slug: true, name: true },
        with: {
          products: {
            where: eq(products.status, "published"),
            orderBy: asc(products.position),
            columns: { slug: true, name: true },
          },
        },
      },
    },
  });

/* lower case, letters and digits only, like utils/search.ts words() */
const squash = (col: SQLWrapper) => sql`regexp_replace(lower(coalesce(${col}, '')), '[^a-z0-9]', '', 'g')`;

/*
  Search candidates: published products in visible categories whose name, group or category text
  contains any of the (already squashed) terms. The route then scores them word by word, so
  this only needs to find a superset. Matching on squashed text lets "tshirt" find "T-shirts".
*/
export async function searchCandidates(terms: string[], limit = 300, tx: Tx = db) {
  const words = [...new Set(terms.map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean))];
  if (!words.length) return [];
  const haystack = sql`${squash(products.name)} || ' ' || ${squash(categoryGroups.name)} || ' ' || ${squash(categories.name)} || ' ' || ${squash(
    categories.title,
  )} || ' ' || ${squash(categories.slug)}`;

  return tx
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      art: products.art,
      color: products.color,
      unitPrice: products.unitPrice,
      unitLabel: products.unitLabel,
      /* the main photo */
      image: sql<string | null>`(select ${productImages.url} from ${productImages} where ${productImages.productId} = ${products.id} order by ${productImages.position} limit 1)`,
      categorySlug: categories.slug,
      categoryName: categories.name,
      categoryTitle: categories.title,
      groupName: categoryGroups.name,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(categoryGroups, eq(categoryGroups.id, products.groupId))
    .where(
      and(
        eq(products.status, "published"),
        eq(categories.visible, true),
        or(...words.map((w) => sql`${haystack} like ${`%${w}%`}`)),
      ),
    )
    .orderBy(asc(categories.position), asc(products.position))
    .limit(limit);
}

/* the fields a FavouriteItem needs, with status so callers can drop unpublished products */
const refColumns = {
  columns: { id: true, slug: true, name: true, art: true, color: true, unitPrice: true, status: true },
  with: {
    category: { columns: { slug: true, name: true, visible: true } },
    images: { columns: { url: true }, orderBy: asc(productImages.position), limit: 1 },
  },
} as const;

export const findProductRefById = (id: string, tx: Tx = db) =>
  tx.query.products.findFirst({ where: eq(products.id, id), ...refColumns });

export const findProductRefByCode = (code: string, tx: Tx = db) =>
  tx.query.products.findFirst({ where: eq(products.code, code), ...refColumns });

export const findProductRefByPath = (categorySlug: string, slug: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: and(
      eq(products.slug, slug),
      inArray(products.categoryId, tx.select({ id: categories.id }).from(categories).where(eq(categories.slug, categorySlug))),
    ),
    ...refColumns,
  });

/* "category/item" pairs from localStorage → published product ids */
export async function findPublishedIdsByPaths(paths: { category: string; item: string }[], tx: Tx = db) {
  if (!paths.length) return [];
  const rows = await tx
    .select({ id: products.id })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(
      and(
        eq(products.status, "published"),
        eq(categories.visible, true),
        or(...paths.map((p) => and(eq(categories.slug, p.category), eq(products.slug, p.item)))),
      ),
    );
  return rows.map((r) => r.id);
}

/* delete one of the user's saved designs; returns false when it isn't theirs or doesn't exist */
export async function deleteOwnSavedDesign(userId: string, id: string, tx: Tx = db) {
  const rows = await tx
    .delete(savedDesigns)
    .where(and(eq(savedDesigns.id, id), eq(savedDesigns.userId, userId)))
    .returning({ id: savedDesigns.id });
  return rows.length > 0;
}
