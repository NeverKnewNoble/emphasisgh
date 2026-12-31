import type { ListKey } from "@/types/admin";
import type { SiteContent } from "@/types/home";
import type { ContactSettings, PromoDeal, TrainingSession } from "@/types/site";
import { createLocalStore } from "./localStore";
import { CONTACT, HERO_SLIDES, PHOTO_DEFAULTS, PROMO_DEALS, PROMO_PAGE, SHOP_PAGE, SOCIAL_LINKS, READY_ITEMS, TRAINING_SESSIONS } from "./sampleData";

/* Everything the admin can change on the storefront without a developer: hero slides, contact
   details and map, social links, promo prices, training courses, ready-made products and the product photo size.
   The storefront reads it from the API (GET /api/site, hydrated in the shop layout; see hooks/useSiteContent).
   SITE_DEFAULTS only fills a part the server sends back empty. */

/* @deprecated: the old in-browser copy of the admin's changes. Nothing reads it any more;
   it stays only until the admin editors save through the API, then it goes. */
const store = createLocalStore<Partial<SiteContent>>("emfarsis-site-content", {});

const DEFAULT_CONTACT: ContactSettings = {
  phone: CONTACT.phone,
  altPhone: CONTACT.altPhone,
  whatsapp: CONTACT.whatsapp,
  email: CONTACT.email,
  location: CONTACT.location,
  hours: CONTACT.hours,
  mapQuery: CONTACT.mapQuery,
};

export const SITE_DEFAULTS: SiteContent = {
  heroSlides: HERO_SLIDES,
  socials: SOCIAL_LINKS,
  contact: DEFAULT_CONTACT,
  promos: PROMO_DEALS,
  promoPage: PROMO_PAGE,
  training: TRAINING_SESSIONS,
  photoDefaults: PHOTO_DEFAULTS,
  readyItems: READY_ITEMS,
  readySections: [],
  shopPage: SHOP_PAGE,
};

/* saved parts on top of the defaults; a missing or empty part (e.g. saved before that part
   existed) falls back to its default instead of wiping it out */
export const withDefaults = (saved: Partial<SiteContent> | null): SiteContent => ({
  ...SITE_DEFAULTS,
  ...Object.fromEntries(Object.entries(saved ?? {}).filter(([, v]) => v !== undefined && v !== null)),
});

/** @deprecated save through the admin services instead; this only writes the unused browser copy */
export function saveSiteContent(patch: Partial<SiteContent>) {
  store.set({ ...store.get(), ...patch });
}

/** @deprecated reset through adminSettingsService instead; this only writes the unused browser copy */
export function resetSiteContent(key: keyof SiteContent) {
  const { [key]: _removed, ...rest } = store.get();
  store.set(rest);
}

/** @deprecated save through the admin collection services instead; this only writes the unused browser copy */
export function saveList<K extends ListKey>(key: K, list: SiteContent[K]): string | null {
  try {
    saveSiteContent({ [key]: list } as Partial<SiteContent>);
    return null;
  } catch {
    return "Couldn't save: this browser's storage is full. Try fewer or smaller pictures.";
  }
}

/* A new, empty promotion */
export const blankDeal = (): PromoDeal => ({
  id: "new-deal",
  name: "",
  href: "/shop",
  art: "deals",
  now: 0,
  unit: "",
  active: true,
});

/* A new, empty training course */
export const blankCourse = (): TrainingSession => ({
  id: "new-course",
  title: "",
  description: "",
  price: 0,
  duration: "",
  period: "",
  open: true,
});

/* "020 680 0707" → "tel:+233206800707"; numbers already in +233 form are kept */
export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("233")) return `tel:+${digits}`;
  return `tel:+233${digits.replace(/^0/, "")}`;
}

export const mapEmbedUrl = (query: string) => `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
export const mapLinkUrl = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* "30% off", or the deal's own offer line */
export function dealLabel(deal: PromoDeal) {
  if (deal.offer?.trim()) return deal.offer;
  if (deal.was && deal.was > deal.now) return `${Math.round((1 - deal.now / deal.was) * 100)}% off`;
  return "";
}
