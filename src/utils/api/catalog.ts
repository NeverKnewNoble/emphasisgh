import type {
  DeliveryOptionRow, HeroSlideRow, PromoDealRow, ReadyItemRow, ReadyItemSizeRow, SiteSettings, TrainingCourseRow,
} from "@/types/db";
import type { FavouriteSource, MenuCategory, ProductWithRelations, TypePageRow } from "@/types/api/catalog";
import type { ProductType } from "@/types/catalog";
import type { FavouriteItem } from "@/types/favourites";
import type { HeroSlide } from "@/types/home";
import type { CategoryMenuItem, CategoryPicture } from "@/types/navigation";
import type { DeliveryOption, Product } from "@/types/product";
import type { PromoDeal, ReadyItem, TrainingSession } from "@/types/site";
import { groupItems } from "@/utils/catalog";
import { formatCedi } from "@/utils/format";
import { productHref } from "@/utils/product";
import { isSoldOut } from "@/utils/readyItems";
import {
  CATEGORY_PHOTOS,
  NAV_CATEGORIES,
  PHOTO_DEFAULTS,
  PROMO_PAGE,
  RUSH_ORDER,
  SEARCH_SYNONYMS,
  SHOP_PAGE,
  SOCIAL_LINKS,
} from "@/utils/sampleData";
import { SITE_DEFAULTS } from "@/utils/siteContent";

/* Pure row → storefront mappers and search helpers behind the public catalogue reads (_lib/catalog.ts). */

export const opt = <T>(v: T | null | undefined) => (v === null ? undefined : v);

/* ---------- settings defaults (utils/sampleData, as SITE_DEFAULTS does) ---------- */

export const SETTING_DEFAULTS: SiteSettings = {
  contact: SITE_DEFAULTS.contact,
  socials: SOCIAL_LINKS,
  promo_page: PROMO_PAGE,
  shop_page: SHOP_PAGE,
  photo_defaults: PHOTO_DEFAULTS,
  rush_order: RUSH_ORDER,
};

/* ---------- product ---------- */

/* the product page shape utils/product.ts getProduct() builds, plus the uploaded photos */
export function toProduct(row: ProductWithRelations): Product & { images: string[] } {
  const groupName = row.group?.name ?? "";
  return {
    id: row.code,
    slug: row.slug,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    groupName,
    ...(row.type && { typeSlug: row.type.slug, typeName: row.type.name, typeCount: row.type.publishedCount }),
    name: row.name,
    art: row.art,
    color: opt(row.color),
    summary: row.summary,
    badges: row.badges,
    unitPrice: row.unitPrice,
    unitLabel: row.unitLabel,
    tiers: row.tiers,
    options: row.variations.map(({ set }) => ({
      id: set.key,
      label: set.name,
      display: set.display,
      required: set.required || undefined,
      choices: set.choices.map((c) => ({
        id: c.key,
        label: c.label,
        detail: opt(c.detail),
        hex: opt(c.hex),
        priceDelta: c.priceDelta || undefined,
        priceFactor: c.priceFactor !== 1 ? c.priceFactor : undefined,
        recommended: c.recommended || undefined,
        size: c.sizeW && c.sizeH ? { w: c.sizeW, h: c.sizeH } : undefined,
      })),
    })),
    highlights: row.highlights,
    storyTitle: row.storyTitle,
    story: row.story,
    specs: [
      { label: "Product ID", value: row.code },
      { label: "Type", value: row.name },
      { label: "Category", value: `${row.category.name}, ${groupName.toLowerCase()}` },
      ...row.specs,
      { label: "Turnaround", value: row.turnaround },
    ],
    turnaround: row.turnaround,
    customSize: opt(row.customSize),
    images: row.images.map((i) => i.url),
  };
}

/* ---------- product types ---------- */

/* a type's list page; each card links under the type's address */
export const toProductType = (row: TypePageRow): ProductType => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  intro: row.intro,
  picture: opt(row.picture) ?? row.products[0]?.images[0]?.url,
  categorySlug: row.category.slug,
  categoryName: row.category.name,
  groupSlug: row.group?.slug,
  groupName: row.group?.name,
  products: row.products.map((p) => ({
    slug: p.slug,
    name: p.name,
    summary: p.summary,
    art: p.art,
    color: opt(p.color),
    image: p.images[0]?.url,
    price: p.unitPrice,
    href: productHref({ categorySlug: row.category.slug, slug: p.slug, typeSlug: row.slug, typeCount: row.products.length }),
  })),
});

/* ---------- favourites ---------- */

/* the product's link, under its type's address when the type holds 2+ published products */
export const hrefOf = (p: { slug: string; category: { slug: string }; type?: { slug: string; publishedCount: number } | null }) =>
  productHref({ categorySlug: p.category.slug, slug: p.slug, typeSlug: p.type?.slug, typeCount: p.type?.publishedCount });

export const toFavourite = (p: FavouriteSource): FavouriteItem => ({
  id: `${p.category.slug}/${p.slug}`,
  href: hrefOf(p),
  name: p.name,
  categoryName: p.category.name,
  art: p.art,
  color: opt(p.color),
  price: p.unitPrice,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

/* ---------- menu ---------- */

export const pictureOf = (c: Pick<MenuCategory, "slug" | "image" | "imagePosition">): CategoryPicture | undefined =>
  c.image ? { src: c.image, position: opt(c.imagePosition) } : CATEGORY_PHOTOS[c.slug];

/*
  Category bar entries as components/home/Navbar.tsx builds them: "All Products" (a panel of every
  category), then each visible category with its groups and published items, then the non-shop
  links (Shop, Promotions, Training) from NAV_CATEGORIES.
*/
export function toMenu(cats: MenuCategory[]): CategoryMenuItem[] {
  const navLabel = (slug: string) => NAV_CATEGORIES.find((n) => n.href === `/shop/${slug}`)?.label;
  const all: CategoryMenuItem = {
    label: NAV_CATEGORIES.find((n) => n.href === "/shop")?.label ?? "All Products",
    href: "/shop",
    picture: CATEGORY_PHOTOS.all,
    categories: cats.map((c) => ({ href: `/shop/${c.slug}`, name: c.name, picture: pictureOf(c) })),
  };
  const shop: CategoryMenuItem[] = cats.map((c) => ({
    label: navLabel(c.slug) ?? c.name,
    href: `/shop/${c.slug}`,
    slug: c.slug,
    picture: pictureOf(c),
    groups: c.groups
      .map((g) => ({ slug: g.slug, name: g.name, items: groupItems(g).map(({ slug, name }) => ({ slug, name })) }))
      .filter((g) => g.items.length > 0),
  }));
  const extras = NAV_CATEGORIES.filter((n) => !n.href.startsWith("/shop"));
  return [all, ...shop, ...extras];
}

/* ---------- search (same matching rules as utils/search.ts, over the database) ---------- */

export const stem = (word: string) => {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  return w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
};
export const words = (text: string) => text.replace(/&/g, " ").split(/\s+/).map(stem).filter(Boolean);
export const hit = (term: string, list: string[]) =>
  list.some((w) => w === term || (term.length >= 3 && w.startsWith(term)));
export const expand = (term: string) => [term, ...(SEARCH_SYNONYMS[term] ?? []).map(stem)];

/* ---------- ready-made store ---------- */

export const toReadyItem = (row: ReadyItemRow & { sizes: ReadyItemSizeRow[] }): ReadyItem => {
  const item: ReadyItem = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: row.price,
    was: opt(row.was),
    images: row.images,
    art: row.art,
    color: opt(row.color),
    sizes: row.sizes.map((s) => ({
      id: s.id,
      label: s.label,
      size: s.sizeW && s.sizeH ? { w: s.sizeW, h: s.sizeH } : undefined,
      priceDelta: s.priceDelta || undefined,
      soldOut: s.soldOut || undefined,
    })),
    tag: opt(row.tag),
    sectionId: opt(row.sectionId),
    colors: row.colors ?? [],
    stockNote: opt(row.stockNote),
    soldOut: row.soldOut || undefined,
    active: row.active,
    featured: row.featured,
  };
  return isSoldOut(item) ? { ...item, soldOut: true } : item;
};

/* ---------- site content ---------- */

export function toHeroSlide(row: HeroSlideRow): HeroSlide {
  return {
    id: row.id,
    kind: "image",
    image: row.image ?? "",
    mobileImage: opt(row.mobileImage),
    alt: opt(row.alt),
    href: opt(row.href),
    hidden: row.hidden || undefined,
    kicker: opt(row.kicker),
    title: opt(row.title),
    body: opt(row.body),
    cta: opt(row.cta),
    ctaHref: opt(row.ctaHref),
    style: opt(row.style),
  };
}

export const toPromoDeal = (row: PromoDealRow): PromoDeal => ({
  id: row.id,
  name: row.name,
  href: row.href,
  art: row.art,
  color: opt(row.color),
  image: opt(row.image),
  was: opt(row.was),
  now: row.now,
  offer: opt(row.offer),
  unit: row.unit,
  active: row.active,
});

export const toTrainingSession = (row: TrainingCourseRow): TrainingSession => ({
  id: row.id,
  title: row.title,
  description: row.description,
  price: row.price,
  duration: row.duration,
  period: row.period,
  seats: opt(row.seats),
  open: row.open,
});

/* ---------- delivery ---------- */

export const toDeliveryOption = (row: DeliveryOptionRow): DeliveryOption => ({
  id: row.id,
  label: row.label,
  timing: row.timing,
  price: row.fee === 0 ? "Free" : formatCedi(row.fee),
  fee: row.fee,
});
