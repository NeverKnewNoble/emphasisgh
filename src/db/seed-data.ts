/* Pure mapping from the UI sample data (utils/sampleData.ts) to database rows.
   No database import here, so these functions can be run and checked without a connection.
   seed.ts inserts the rows and fills in the generated ids (category, group, set, product). */
import type { AdminOrder } from "@/types/admin";
import type { OptionGroup, Product } from "@/types/product";
import type { ReadyItem } from "@/types/site";
import type { deliveryOptions, heroSlides, promoDeals, trainingCourses } from "./schema";
import type {
  CategorySeed, Insert, OrderSeed, ProductSeed, ReadyItemSeed, SiteSettings, VariationSetSeed,
} from "@/types/db";
import { adminSubtotal, adminTotal } from "@/utils/adminOrders";
import { allProductParams, getProduct } from "@/utils/product";
import {
  ADMIN_DRAFT_IDS, ADMIN_ORDERS, CATEGORIES, CATEGORY_PHOTOS, CONTACT, DELIVERY_OPTIONS, HERO_SLIDES, PHOTO_DEFAULTS,
  PROMO_DEALS, PROMO_PAGE, READY_ITEMS, RUSH_ORDER, SHOP_PAGE, SOCIAL_LINKS, TRAINING_SESSIONS,
} from "@/utils/sampleData";

/* ---------- Categories and groups ---------- */

/* art, colour and tone come from the first header tile, as utils/admin.ts adminCategories does */
export const categorySeeds = (): CategorySeed[] =>
  CATEGORIES.map((c, i) => ({
    row: {
      slug: c.slug,
      name: c.name,
      title: c.title,
      intro: c.intro,
      highlights: c.highlights,
      art: c.highlights[0].art,
      color: c.highlights[0].color ?? null,
      tone: c.highlights[0].tone,
      image: CATEGORY_PHOTOS[c.slug]?.src ?? null,
      imagePosition: CATEGORY_PHOTOS[c.slug]?.position ?? null,
      visible: true,
      position: i,
    },
    groups: c.groups.map((g, j) => ({ slug: g.slug, name: g.name, allLabel: g.allLabel, position: j })),
  }));

/* ---------- Variation sets ---------- */

/* Same signature as utils/admin.ts buildVariations: two option groups that look the same to the
   admin (label, display, required, choice labels) become one shared set */
export const optionSignature = (g: OptionGroup) =>
  `${g.label}|${g.display}|${g.required ? "required" : ""}|${g.choices.map((c) => c.label).join(",")}`;

/* Every product built the way the product page builds it, in catalogue order */
export const sampleProducts = (): Product[] =>
  allProductParams().flatMap(({ category, item }) => getProduct(category, item) ?? []);

/* One set per unique option signature, in the order they are first met */
export function variationSetSeeds(list: Product[] = sampleProducts()): VariationSetSeed[] {
  const bySignature = new Map<string, VariationSetSeed>();
  for (const product of list) {
    for (const g of product.options) {
      const signature = optionSignature(g);
      if (bySignature.has(signature)) continue;
      bySignature.set(signature, {
        signature,
        // the original option id: it is the selection key the product page and carts use
        row: { key: g.id, name: g.label, display: g.display, required: g.required ?? false },
        choices: g.choices.map((c, i) => ({
          key: c.id,
          label: c.label,
          detail: c.detail ?? null,
          hex: c.hex ?? null,
          priceDelta: c.priceDelta ?? 0,
          priceFactor: c.priceFactor ?? 1,
          recommended: c.recommended ?? false,
          sizeW: c.size?.w ?? null,
          sizeH: c.size?.h ?? null,
          position: i,
        })),
      });
    }
  }
  return [...bySignature.values()];
}

/* ---------- Products ---------- */

/* getProduct adds these specs itself from other fields, so they aren't stored */
const GENERATED_SPECS = new Set(["Product ID", "Type", "Category", "Turnaround"]);

export function productSeeds(list: Product[] = sampleProducts(), publishedAt = new Date()): ProductSeed[] {
  return list.map((p) => {
    const cat = CATEGORIES.find((c) => c.slug === p.categorySlug)!;
    const group = cat.groups.find((g) => g.items.some((i) => i.slug === p.slug))!;
    const draft = ADMIN_DRAFT_IDS.includes(p.id);
    return {
      categorySlug: cat.slug,
      groupSlug: group.slug,
      signatures: p.options.map(optionSignature),
      row: {
        code: p.id,
        slug: p.slug,
        name: p.name,
        summary: p.summary,
        badges: p.badges,
        unitPrice: p.unitPrice,
        unitLabel: p.unitLabel,
        minQuantity: p.tiers[0]?.qty ?? 1,
        tiers: p.tiers,
        highlights: p.highlights,
        storyTitle: p.storyTitle,
        story: p.story,
        specs: p.specs.filter((s) => !GENERATED_SPECS.has(s.label)),
        turnaround: p.turnaround,
        art: p.art,
        color: p.color ?? null,
        customSize: p.customSize ?? null,
        status: draft ? "draft" : "published",
        publishedAt: draft ? null : publishedAt,
        position: group.items.findIndex((i) => i.slug === p.slug),
      },
    };
  });
}

/* ---------- Ready-made items ---------- */

export const readyItemSeeds = (list: ReadyItem[] = READY_ITEMS): ReadyItemSeed[] =>
  list.map((r, i) => ({
    row: {
      slug: r.slug,
      name: r.name,
      description: r.description,
      price: r.price,
      was: r.was ?? null,
      images: r.images,
      art: r.art,
      color: r.color ?? null,
      tag: r.tag ?? null,
      stockNote: r.stockNote ?? null,
      soldOut: r.soldOut ?? false,
      active: r.active,
      featured: r.featured,
      position: i,
    },
    sizes: r.sizes.map((s, j) => ({
      label: s.label,
      sizeW: s.size?.w ?? null,
      sizeH: s.size?.h ?? null,
      priceDelta: s.priceDelta ?? 0,
      soldOut: s.soldOut ?? false,
      position: j,
    })),
  }));

/* ---------- Checkout, settings and home page content ---------- */

export const deliveryOptionRows = (): Insert<typeof deliveryOptions>[] =>
  DELIVERY_OPTIONS.map((d, i) => ({ id: d.id, label: d.label, timing: d.timing, fee: d.fee, position: i }));

/* The contact fields the admin edits, picked the same way as DEFAULT_CONTACT in utils/siteContent.ts */
export const siteSettingValues = (): SiteSettings => ({
  contact: {
    phone: CONTACT.phone,
    altPhone: CONTACT.altPhone,
    whatsapp: CONTACT.whatsapp,
    email: CONTACT.email,
    location: CONTACT.location,
    hours: CONTACT.hours,
    mapQuery: CONTACT.mapQuery,
  },
  socials: SOCIAL_LINKS,
  promo_page: PROMO_PAGE,
  shop_page: SHOP_PAGE,
  photo_defaults: PHOTO_DEFAULTS,
  rush_order: RUSH_ORDER,
});

/* The banners in HERO_SLIDES (none by default) */
export const heroSlideRows = (): Insert<typeof heroSlides>[] =>
  HERO_SLIDES.map((s, i) => ({
    kind: s.kind,
    position: i,
    hidden: s.hidden ?? false,
    image: s.image,
    mobileImage: s.mobileImage ?? null,
    alt: s.alt ?? null,
    href: s.href ?? null,
    kicker: s.kicker ?? null,
    title: s.title ?? null,
    body: s.body ?? null,
    cta: s.cta ?? null,
    ctaHref: s.ctaHref ?? null,
    style: s.style ?? null,
  }));

export const promoDealRows = (): Insert<typeof promoDeals>[] =>
  PROMO_DEALS.map((d, i) => ({
    name: d.name,
    href: d.href,
    art: d.art,
    color: d.color ?? null,
    image: d.image ?? null,
    was: d.was ?? null,
    now: d.now,
    offer: d.offer ?? null,
    unit: d.unit,
    active: d.active,
    position: i,
  }));

export const trainingCourseRows = (): Insert<typeof trainingCourses>[] =>
  TRAINING_SESSIONS.map((t, i) => ({
    title: t.title,
    description: t.description,
    price: t.price,
    duration: t.duration,
    period: t.period,
    seats: t.seats ?? null,
    open: t.open,
    position: i,
  }));

/* ---------- Sample orders (only with SEED_SAMPLE_ORDERS=1) ---------- */

/* "024 555 0182" → "+233245550182"; numbers already in +233 form are kept */
export function normalisePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("233")) return `+${digits}`;
  return `+233${digits.replace(/^0/, "")}`;
}

/* the number part of "EMF-24131" */
export const orderNumberValue = (number: string) => Number(number.replace(/\D/g, ""));

/* productLinks: product code → its web address pieces, for each line's href */
export function orderSeeds(
  productLinks: Map<string, { categorySlug: string; slug: string }>,
  list: AdminOrder[] = ADMIN_ORDERS,
): OrderSeed[] {
  return list.map((o) => {
    const placedAt = new Date(o.placed);
    const method = o.payment.method === "Card" ? "card" : "momo";
    const total = adminTotal(o);
    return {
      row: {
        number: o.id,
        customerName: o.customer.name,
        customerPhone: normalisePhone(o.customer.phone),
        customerEmail: o.customer.email.toLowerCase(),
        deliveryMethod: o.fulfilment === "pickup" ? "pickup" : "accra",
        fulfilment: o.fulfilment,
        street: o.address ?? null,
        subtotal: adminSubtotal(o),
        deliveryFee: o.delivery,
        total,
        paymentMethod: method,
        paymentStatus: o.payment.status,
        status: o.status,
        customerNote: o.customerNote ?? null,
        placedAt,
      },
      items: o.lines.map((l, i) => {
        const link = productLinks.get(l.productId);
        return {
          position: i,
          kind: "product" as const,
          productCode: l.productId,
          name: l.product,
          href: link ? `/shop/${link.categorySlug}/${link.slug}` : "/shop",
          art: l.art,
          color: l.color ?? null,
          unitLabel: l.unitLabel,
          options: l.options,
          quantity: l.quantity,
          basePrice: l.unitPrice,
          unitPrice: l.unitPrice,
          lineTotal: Math.round(l.unitPrice * l.quantity * 100) / 100,
        };
      }),
      events: o.history.map((e) => ({ status: e.status, note: e.note ?? null, actorName: e.by, at: new Date(e.at) })),
      payment:
        o.payment.status === "paid"
          ? {
              provider: "manual",
              method,
              reference: o.payment.reference ?? `MANUAL-${o.id}`,
              amount: total,
              status: "paid",
              paidAt: placedAt,
            }
          : undefined,
    };
  });
}
