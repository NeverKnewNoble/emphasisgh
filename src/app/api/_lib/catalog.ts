import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  findProductRefByCode,
  findProductRefById,
  findProductRefByPath,
  listMenuCategories,
  searchCandidates,
} from "@/db/queries/catalog-routes";
import { findCategoryWithProducts, findProductById, findProductByPath, listCategories } from "@/db/queries/catalog";
import { findTypePage, listTypedProductPaths } from "@/db/queries/product-types";
import { listDeliveryOptions } from "@/db/queries/checkout";
import { getSettings, listHeroSlides, listPromoDeals, listTrainingCourses } from "@/db/queries/content";
import { nearestProductNames } from "@/db/queries/search";
import { listFavourites } from "@/db/queries/shopping";
import { findReadyItemBySlug, listReadyItems } from "@/db/queries/ready";
import { findVisibleReadySection, listVisibleReadySections } from "@/db/queries/ready-sections-public";
import type { readySections } from "@/db/schema";
import type { ReadySection } from "@/types/site";
import type { SiteSettings } from "@/types/db";
import type { SiteContent } from "@/types/home";
import type { FavouriteItem } from "@/types/favourites";
import type { ProductType, ShopCategory, ShopItemResolution } from "@/types/catalog";
import { productParams, toShopCategory } from "@/utils/catalog";
import type { DeliveryOption } from "@/types/product";
import type { SearchCategoryMatch, SearchOutcome, SearchResult, SearchSort } from "@/types/search";
import {
  expand,
  hit,
  isUuid,
  opt,
  SETTING_DEFAULTS,
  toDeliveryOption,
  toFavourite,
  toHeroSlide,
  toMenu,
  toProduct,
  toProductType,
  toPromoDeal,
  toReadyItem,
  toTrainingSession,
  words,
} from "@/utils/api/catalog";
import { NAV_CATEGORIES } from "@/utils/sampleData";
import { TAGS } from "./cache";

/*
  Public catalogue and content reads for the storefront routes.
  Cached readers use "use cache" + cacheTag + cacheLife("hours"); admin writes call invalidate().
  They take only plain arguments and never read cookies or headers.
*/

/* published product in a visible category, or null (drafts and hidden categories 404).
   Found by its own slug wherever it is listed; productHref(product) gives its proper address. */
export async function getProductPage(categorySlug: string, itemSlug: string) {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const row = await findProductByPath(categorySlug, itemSlug);
  if (!row || row.status !== "published" || !row.category.visible) return null;
  return toProduct(row);
}

/* ---------- product types (menu items with a list page) ---------- */

/* a type's list page for /shop/{category}/{type}: null when unknown, hidden, or holding fewer than 2 published products */
export async function getProductTypePage(categorySlug: string, typeSlug: string): Promise<ProductType | null> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const row = await findTypePage(categorySlug, typeSlug);
  if (!row || !row.category.visible || row.products.length < 2) return null;
  return toProductType(row);
}

/*
  What /shop/{category}/{item} shows: a type with 2+ published products → its list page;
  a type with one → that product (whose slug may differ from the type's); otherwise a product
  with that slug (which may sit in a 2+ type: compare productHref(product) to redirect). null → 404.
*/
export async function resolveShopItem(categorySlug: string, item: string): Promise<ShopItemResolution | null> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const row = await findTypePage(categorySlug, item);
  if (row?.category.visible) {
    if (row.products.length >= 2) return { kind: "type", type: toProductType(row) };
    if (row.products.length === 1) {
      const only = await findProductById(row.products[0].id);
      if (only && only.status === "published") return { kind: "product", product: toProduct(only) };
    }
  }
  const product = await getProductPage(categorySlug, item);
  return product ? { kind: "product", product } : null;
}

/* /shop/{category}/{type}/{product}: the product, only when it belongs to that type */
export async function getProductInType(categorySlug: string, typeSlug: string, productSlug: string) {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const product = await getProductPage(categorySlug, productSlug);
  return product && product.typeSlug === typeSlug ? product : null;
}

/* generateStaticParams for /shop/[category]/[item]: every product page and 2+ type list page address */
export async function listShopItemParams(): Promise<{ category: string; item: string }[]> {
  return productParams(await listShopCategories());
}

/* generateStaticParams for /shop/[category]/[item]/[product]: products inside 2+ types */
export async function listTypedProductParams(): Promise<{ category: string; item: string; product: string }[]> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const rows = await listTypedProductPaths();
  return rows.map((r) => ({ category: r.category, item: r.type, product: r.product }));
}

/* ---------- favourites ---------- */

/* A product reference from the browser: the database id, the EMF code, or "category/item"
   (what FavouriteItem.id and the localStorage favourites hold). Not cached: per-user writes use it. */
export async function findProductRef(ref: string) {
  const r = ref.trim();
  if (r.includes("/")) {
    const [category, item, ...rest] = r.split("/");
    return category && item && !rest.length ? findProductRefByPath(category, item) : undefined;
  }
  if (isUuid(r)) return findProductRefById(r);
  if (/^EMF-\d+$/i.test(r)) return findProductRefByCode(r.toUpperCase());
  return undefined;
}

/* ---------- menu ---------- */

export async function getMenu() {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  return toMenu(await listMenuCategories());
}

/* ---------- search (same matching rules as utils/search.ts, over the database) ---------- */

/* visible categories with their published product counts, for the chips and the categories row */
async function searchCategories() {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const cats = await listMenuCategories();
  return cats.map((c) => ({
    slug: c.slug,
    name: c.name,
    art: c.highlights[0]?.art ?? c.art,
    color: opt(c.highlights[0]?.color ?? c.color),
    text: words(`${c.name} ${c.title} ${c.slug.replace(/-/g, " ")} ${NAV_CATEGORIES.find((n) => n.href === `/shop/${c.slug}`)?.label ?? ""}`),
    count: new Set(c.groups.flatMap((g) => [...g.products, ...g.types.flatMap((t) => t.products)].map((p) => p.slug))).size,
  }));
}

/* the part of a search that depends only on q; category filter and sort are applied after */
async function searchBase(q: string) {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");

  const terms = words(q);
  if (!terms.length) return null;
  const phrase = terms.join(" ");
  const cats = await searchCategories();

  const rows = await searchCandidates(terms.flatMap(expand));
  const scored: SearchResult[] = [];
  for (const r of rows) {
    const nameWords = words(r.name);
    const otherWords = words(
      `${r.groupName ?? ""} ${r.categoryName} ${r.categoryTitle} ${r.categorySlug.replace(/-/g, " ")} ${
        NAV_CATEGORIES.find((n) => n.href === `/shop/${r.categorySlug}`)?.label ?? ""
      }`,
    );
    let score = 0;
    for (const term of terms) {
      const options = expand(term);
      if (options.some((t) => hit(t, nameWords))) score += 10;
      else if (options.some((t) => hit(t, otherWords))) score += 4;
      else {
        score = 0;
        break;
      }
    }
    if (!score) continue;
    const name = nameWords.join(" ");
    if (name === phrase) score += 30;
    else if (name.startsWith(phrase)) score += 12;
    const favourite = toFavourite({
      ...r,
      category: { slug: r.categorySlug, name: r.categoryName },
      type: r.typeSlug ? { slug: r.typeSlug, publishedCount: r.typeCount } : null,
    });
    scored.push({
      id: favourite.id,
      href: favourite.href,
      name: r.name,
      categorySlug: r.categorySlug,
      categoryName: r.categoryName,
      groupName: r.groupName ?? "",
      art: r.art,
      color: opt(r.color),
      price: r.unitPrice,
      unitLabel: r.unitLabel,
      favourite,
      score,
    });
  }

  // when some products have every word in their name, leave out the ones that only matched by category
  const byName = terms.length * 10;
  const matched = scored.some((r) => r.score >= byName) ? scored.filter((r) => r.score >= byName) : scored;

  const categories: SearchCategoryMatch[] = cats
    .filter((c) => c.count > 0 && terms.every((t) => expand(t).some((x) => hit(x, c.text))))
    .map(({ slug, name, art, color, count }) => ({ slug, name, art, color, count }));

  if (!matched.length) {
    const longest = [...terms].sort((a, b) => b.length - a.length)[0];
    const near = await nearestProductNames(q.length > longest.length ? q : longest, 4);
    return { matched, filters: [], categories: [], suggestions: [...new Set(near.map((n) => n.name))] };
  }

  const filters = cats
    .map((c) => ({ slug: c.slug, name: c.name, count: matched.filter((r) => r.categorySlug === c.slug).length }))
    .filter((f) => f.count > 0);
  return { matched, filters, categories, suggestions: [] as string[] };
}

export async function search({ q, category, sort }: { q: string; category?: string; sort: SearchSort }): Promise<SearchOutcome> {
  const base = await searchBase(q.trim().slice(0, 80).toLowerCase());
  if (!base) return { results: [], total: 0, filters: [], categories: [], suggestions: [] };
  const { matched, filters, categories, suggestions } = base;
  const inCategory = category && filters.some((f) => f.slug === category) ? matched.filter((r) => r.categorySlug === category) : matched;
  const results = [...inCategory].sort((a, b) =>
    sort === "price-low" ? a.price - b.price : sort === "price-high" ? b.price - a.price : b.score - a.score || a.price - b.price,
  );
  return { results, total: matched.length, filters, categories, suggestions };
}

/* ---------- ready-made store ---------- */

/* every active item, in shop order */
export async function listLiveReadyItems() {
  "use cache";
  cacheTag(TAGS.ready);
  cacheLife("hours");
  return (await listReadyItems({ activeOnly: true })).map(toReadyItem);
}

export async function getLiveReadyItem(slug: string) {
  "use cache";
  cacheTag(TAGS.ready);
  cacheLife("hours");
  const row = await findReadyItemBySlug(slug);
  return row?.active ? toReadyItem(row) : null;
}

/* a ready_sections row as the storefront's ReadySection */
const toReadySection = (row: typeof readySections.$inferSelect): ReadySection => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  group: row.group,
  ...(row.picture ? { picture: row.picture } : {}),
  position: row.position,
  visible: row.visible,
});

/* the visible Shop page tiles, in shop order */
export async function listLiveReadySections() {
  "use cache";
  cacheTag(TAGS.ready);
  cacheLife("hours");
  return (await listVisibleReadySections()).map(toReadySection);
}

/* one visible tile for /ready-made/c/[section], or null (hidden and unknown sections 404) */
export async function getLiveReadySection(slug: string) {
  "use cache";
  cacheTag(TAGS.ready);
  cacheLife("hours");
  const row = await findVisibleReadySection(slug);
  return row ? toReadySection(row) : null;
}

/* ---------- site content ---------- */

/* every setting, saved value or default */
async function allSettings(): Promise<SiteSettings> {
  const saved = await getSettings(Object.keys(SETTING_DEFAULTS) as (keyof SiteSettings)[]);
  return { ...SETTING_DEFAULTS, ...Object.fromEntries(Object.entries(saved).filter(([, v]) => v != null)) };
}

/* what useSiteContent() returns: visible slides, settings, active deals, open courses, active ready items,
   the visible Shop page sections and the Shop page banner */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(TAGS.site, TAGS.ready);
  cacheLife("hours");
  const [slides, settings, deals, courses, ready, sections] = await Promise.all([
    listHeroSlides({ visibleOnly: true }),
    allSettings(),
    listPromoDeals({ activeOnly: true }),
    listTrainingCourses({ openOnly: true }),
    listReadyItems({ activeOnly: true }),
    listVisibleReadySections(),
  ]);
  return {
    heroSlides: slides.map(toHeroSlide),
    socials: settings.socials,
    contact: settings.contact,
    promos: deals.map(toPromoDeal),
    promoPage: settings.promo_page,
    training: courses.map(toTrainingSession),
    photoDefaults: settings.photo_defaults,
    readyItems: ready.map(toReadyItem),
    readySections: sections.map(toReadySection),
    shopPage: settings.shop_page,
  };
}

/* ---------- delivery ---------- */

/* checkout's delivery choices and the rush order setting (CheckoutViewProps) */
export async function getDeliveryOptions(): Promise<{ delivery: DeliveryOption[]; rush: SiteSettings["rush_order"] }> {
  "use cache";
  cacheTag(TAGS.delivery);
  cacheLife("hours");
  const [rows, saved] = await Promise.all([listDeliveryOptions({ activeOnly: true }), getSettings(["rush_order"])]);
  return { delivery: rows.map(toDeliveryOption), rush: saved.rush_order ?? SETTING_DEFAULTS.rush_order };
}

/* ---------- favourites (per user, never cached) ---------- */

/* the viewer's favourites as FavouriteItem[], newest first; unpublished products are left out */
export async function listFavouriteItems(userId: string): Promise<FavouriteItem[]> {
  const rows = await listFavourites(userId);
  return rows.filter((f) => f.product.status === "published").map((f) => toFavourite(f.product));
}

/* ---------- shop pages ---------- */

/* every visible category with its groups and published products, in shop order (/shop, static params) */
export async function listShopCategories(): Promise<ShopCategory[]> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const cats = await listCategories({ visibleOnly: true });
  const rows = await Promise.all(cats.map((c) => findCategoryWithProducts(c.slug)));
  return rows.filter((r) => r != null).map(toShopCategory);
}

/* one visible category for /shop/[category], or null (hidden and unknown categories 404) */
export async function getShopCategory(slug: string): Promise<ShopCategory | null> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const row = await findCategoryWithProducts(slug);
  return row?.visible ? toShopCategory(row) : null;
}
