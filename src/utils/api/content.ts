import type {
  ApplicationRow,
  ApplicationStatus,
  ContactMessage,
  DeliveryRow,
  HeroSlideInput,
  MessageRow,
  PromoCode,
  PromoCodeRow,
  ReadyItemInput,
  ReadyRow,
  ReadySectionInput,
  ReadySectionRow,
  TrainingApplication,
} from "@/types/api/content";
import type { DeliveryOption } from "@/types/product";
import type { ReadyItem, ReadySection, ReadySize } from "@/types/site";
import { formatCedi } from "@/utils/format";

/*
  Pure input → row and row → UI mappers for the admin content routes (_lib/content.ts).
  The storefront mappers and SETTING_DEFAULTS are shared with the public reads (utils/api/catalog.ts).
  Only toReadyItem (admin sees the stock switch exactly as saved, not derived from sizes) and
  toDeliveryOption (admin also needs `active`) differ, so those two live here.
*/

/* ---------- ready-made items ---------- */

export const readyItemRow = (v: ReadyItemInput) => ({
  slug: v.slug,
  name: v.name,
  description: v.description,
  price: v.price,
  was: v.was,
  images: v.images,
  art: v.art,
  color: v.color,
  tag: v.tag,
  sectionId: v.sectionId,
  colors: v.colors,
  stockNote: v.stockNote,
  soldOut: v.soldOut,
  active: v.active,
  featured: v.featured,
});

/* the sizes to save; an id is kept only when it is one of this item's own sizes */
export const readySizeRows = (v: ReadyItemInput, ownIds: string[]) =>
  v.sizes.map((s) => ({
    id: s.id && ownIds.includes(s.id) ? s.id : undefined,
    label: s.label,
    sizeW: s.size?.w ?? null,
    sizeH: s.size?.h ?? null,
    priceDelta: s.priceDelta,
    soldOut: s.soldOut,
  }));

export function toReadyItem(r: ReadyRow): ReadyItem {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    price: r.price,
    ...(r.was !== null && { was: r.was }),
    images: r.images,
    art: r.art,
    ...(r.color && { color: r.color }),
    sizes: r.sizes.map(
      (s): ReadySize => ({
        id: s.id,
        label: s.label,
        ...(s.sizeW !== null && s.sizeH !== null && { size: { w: s.sizeW, h: s.sizeH } }),
        ...(s.priceDelta !== 0 && { priceDelta: s.priceDelta }),
        ...(s.soldOut && { soldOut: true }),
      }),
    ),
    ...(r.tag && { tag: r.tag }),
    ...(r.sectionId && { sectionId: r.sectionId }),
    colors: r.colors ?? [],
    ...(r.stockNote && { stockNote: r.stockNote }),
    ...(r.soldOut && { soldOut: true }),
    active: r.active,
    featured: r.featured,
  };
}

/* every picture a product shows: its photos and its colours' photos (for releasePictures) */
export const readyItemPictures = (r: Pick<ReadyRow, "images" | "colors">) => [...r.images, ...(r.colors ?? []).map((c) => c.image)];

/* ---------- Shop page sections ---------- */

export const readySectionRow = (v: ReadySectionInput) => ({
  slug: v.slug,
  name: v.name,
  group: v.group,
  picture: v.picture,
  visible: v.visible,
});

export const toReadySection = (r: ReadySectionRow): ReadySection => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  group: r.group,
  ...(r.picture && { picture: r.picture }),
  position: r.position,
  visible: r.visible,
});

/* ---------- hero slides ---------- */

const EMPTY_SLIDE = { href: null, image: null, mobileImage: null, alt: null, kicker: null, title: null, body: null, cta: null, ctaHref: null, style: null };

/* every column set, so a slide that changes kind doesn't keep the old kind's fields */
export const heroSlideRow = (v: HeroSlideInput) => ({ ...EMPTY_SLIDE, ...v });

/* ---------- promo codes ---------- */

export const toPromoCode = (r: PromoCodeRow): PromoCode => ({
  id: r.id,
  code: r.code,
  description: r.description,
  type: r.type,
  value: r.value,
  minSubtotal: r.minSubtotal,
  ...(r.maxUses !== null && { maxUses: r.maxUses }),
  usedCount: r.usedCount,
  ...(r.startsAt && { startsAt: r.startsAt.toISOString() }),
  ...(r.endsAt && { endsAt: r.endsAt.toISOString() }),
  active: r.active,
  createdAt: r.createdAt.toISOString(),
});

/* the PromoCode shape (ISO strings) used as the base of a PATCH merge */
export const promoCodeForPatch = (r: PromoCodeRow) => ({
  ...toPromoCode(r),
  maxUses: r.maxUses,
  startsAt: r.startsAt?.toISOString() ?? null,
  endsAt: r.endsAt?.toISOString() ?? null,
});

/* ---------- training ---------- */

/* new → contacted → enrolled or declined (a new application can also be settled straight away) */
export const APPLICATION_NEXT: Record<ApplicationStatus, ApplicationStatus[]> = {
  new: ["contacted", "enrolled", "declined"],
  contacted: ["enrolled", "declined"],
  enrolled: [],
  declined: [],
};

export const toTrainingApplication = (r: ApplicationRow): TrainingApplication => ({
  id: r.id,
  ...(r.courseId && { courseId: r.courseId }),
  courseTitle: r.courseTitle,
  name: r.name,
  phone: r.phone,
  ...(r.email && { email: r.email }),
  level: r.level,
  ...(r.message && { message: r.message }),
  status: r.status,
  createdAt: r.createdAt.toISOString(),
});

/* ---------- contact messages ---------- */

export const toContactMessage = (r: MessageRow): ContactMessage => ({
  id: r.id,
  name: r.name,
  email: r.email,
  ...(r.phone && { phone: r.phone }),
  subject: r.subject,
  message: r.message,
  status: r.status,
  createdAt: r.createdAt.toISOString(),
});

/* ---------- delivery options ---------- */

export const toDeliveryOption = (r: DeliveryRow): DeliveryOption & { active: boolean } => ({
  id: r.id,
  label: r.label,
  timing: r.timing,
  price: r.fee > 0 ? formatCedi(r.fee) : "Free",
  fee: r.fee,
  active: r.active,
});
