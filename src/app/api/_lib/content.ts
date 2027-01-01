import "server-only";
import { z, type ZodType } from "zod";
import { db } from "@/db";
import type { SettingKey, SiteSettings, Tx } from "@/types/db";
import { isFullOrder } from "@/db/queries/content-routes";
import type { ArtKind } from "@/types/art";
import type { HeroSlideStyle, SocialNetwork } from "@/types/home";
import { slugify } from "@/utils/format";
import { unprocessable } from "./errors";

/*
  Shared by the admin content routes (ready items, hero slides, promotions, promo codes,
  training, messages, settings, delivery) and the public contact / training forms:
  zod schemas for the bodies and one schema per setting key (the row mappers are in utils/api/content.ts).

  Optional fields accept null as well as being left out. On POST both mean "empty".
  On PATCH a missing field is left as it is and null clears it.
*/

/* ---------- small pieces ---------- */

const round2 = (n: number) => Math.round(n * 100) / 100;

const text = (max: number) => z.string().trim().max(max);
const required = (max: number, message: string) => z.string().trim().min(1, message).max(max);
/* trimmed text; empty becomes null */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((s) => s || null);

const money = (message = "Enter an amount") =>
  z.number({ error: message }).finite().nonnegative(message).max(10_000_000).transform(round2);
const optionalMoney = z.number().finite().nonnegative().max(10_000_000).transform(round2).nullish().transform((n) => n ?? null);

const art = z
  .string()
  .trim()
  .regex(/^[a-z][a-z-]*$/, "Choose a drawing")
  .max(40)
  .transform((s) => s as ArtKind);
const color = z
  .string()
  .trim()
  .regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #07aaf7")
  .nullish()
  .or(z.literal(""))
  .transform((s) => s || null);

/* an uploaded picture: a full https address or a path on this site (not a data: URL) */
const pictureUrl = z
  .string()
  .trim()
  .max(2000)
  .regex(/^(https?:\/\/|\/(?!\/))/, "Upload the picture again");
const optionalPicture = pictureUrl.nullish().or(z.literal("")).transform((s) => s || null);

/* a page on this site, such as /shop/stickers */
const sitePath = z
  .string()
  .trim()
  .max(300)
  .regex(/^\/(?!\/)/, "Use a page on this site, such as /shop/stickers");
/* a site page or a full web address (empty passes here; required fields say so themselves) */
const LINK = /^(\/(?!\/)|https?:\/\/)/;
const link = z
  .string()
  .trim()
  .max(500)
  .refine((s) => !s || LINK.test(s), "Use a page on this site, such as /shop/stickers, or a full https:// address");

export const idsInput = z.object({ ids: z.array(z.uuid()).max(500) });

export const isUuid = (s: string) => z.uuid().safeParse(s).success;

/* Merges a PATCH body over the current value and validates the result with the full schema. */
export async function patchOf<T>(current: object, patch: unknown, schema: ZodType<T>): Promise<T> {
  const p = z.record(z.string(), z.unknown()).parse(patch);
  delete p.id;
  return schema.parse({ ...current, ...p });
}

/* ---------- ready-made items ---------- */

const readySizeInput = z.object({
  id: z.string().max(100).optional(),
  label: required(80, "Enter the size"),
  size: z
    .object({ w: z.number().positive().max(10_000), h: z.number().positive().max(10_000) })
    .nullish()
    .transform((s) => s ?? null),
  priceDelta: optionalMoney.transform((n) => n ?? 0),
  soldOut: z.boolean().nullish().transform((b) => !!b),
});

/* a colour a product comes in (types/site.ts ReadyColor); id is made in the browser */
const readyColorInput = z.object({
  id: z.string().trim().min(1).max(60),
  name: required(40, "Name the colour"),
  hex: z
    .string()
    .trim()
    .regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #1d4ed8")
    .transform((s) => s.toLowerCase()),
  image: optionalPicture.transform((s) => s ?? undefined),
});

export const readyItemInput = z
  .object({
    slug: z
      .string()
      .trim()
      .max(100)
      .nullish()
      .transform((s) => (s ? slugify(s) : "")),
    name: required(120, "Enter the product name"),
    description: text(4000).nullish().transform((s) => s ?? ""),
    price: money("Enter the price").refine((n) => n > 0, "Enter the price"),
    was: optionalMoney,
    images: z.array(pictureUrl).max(12).default([]),
    art,
    color,
    sizes: z.array(readySizeInput).max(100).default([]),
    tag: optionalText(40),
    /* the Shop page tile it is listed under; null = none */
    sectionId: z.uuid("Choose a section").nullish().or(z.literal("")).transform((s) => s || null),
    colors: z.array(readyColorInput).max(30, "Keep it to 30 colours.").default([]),
    stockNote: optionalText(80),
    soldOut: z.boolean().nullish().transform((b) => !!b),
    active: z.boolean().default(true),
    featured: z.boolean().default(false),
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.name) }))
  .refine((v) => v.slug.length > 0, { path: ["slug"], message: "Enter a web address" })
  .refine((v) => v.was === null || v.was > v.price, { path: ["was"], message: "The earlier price should be higher than the price." })
  .refine((v) => new Set(v.sizes.map((s) => s.label.toLowerCase())).size === v.sizes.length, {
    path: ["sizes"],
    message: "Each size can only be listed once.",
  })
  .refine((v) => new Set(v.colors.map((c) => c.name.toLowerCase())).size === v.colors.length, {
    path: ["colors"],
    message: "Each colour can only be listed once.",
  })
  .refine((v) => new Set(v.colors.map((c) => c.id)).size === v.colors.length, { path: ["colors"], message: "Each colour can only be listed once." });

/* a Shop page tile (ready_sections); the web address comes from the name when left empty */
export const readySectionInput = z
  .object({
    slug: z
      .string()
      .trim()
      .max(100)
      .nullish()
      .transform((s) => (s ? slugify(s) : "")),
    name: required(80, "Enter the section name"),
    group: required(60, "Enter the group heading, such as Clothing"),
    picture: optionalPicture,
    visible: z.boolean().default(true),
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.name) }))
  .refine((v) => v.slug.length > 0, { path: ["slug"], message: "Enter a web address" });

/* ---------- hero slides ---------- */

const hidden = z.boolean().nullish().transform((b) => !!b);

/* optional text with its own "too long" message; empty becomes null */
const longText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .nullish()
    .transform((s) => s || null);

/* a banner colour: "#rrggbb" (or "#rgb", widened); empty means the default */
const slideColor = z
  .string()
  .trim()
  .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Use a colour such as #0b1f3a")
  .transform((s) => (s.length === 4 ? `#${[...s.slice(1)].map((c) => c + c).join("")}` : s).toLowerCase())
  .nullish()
  .or(z.literal(""))
  .transform((s) => s || undefined);

/* how one part of the text card lines up */
const slideAlign = z.enum(["left", "center", "right", "justify"], { error: "Choose how the text lines up" }).nullish().transform((a) => a ?? undefined);

/* how a picture sits in its frame, and the part that shows (CSS object-position, "30% 50%") */
const pictureFit = z.enum(["contain", "cover"], { error: "Choose how the picture fits" }).nullish().transform((f) => f ?? undefined);
const picturePosition = z
  .string()
  .regex(/^(100|\d{1,2})% (100|\d{1,2})%$/, "Move the picture again")
  .nullish()
  .transform((p) => p ?? undefined);

/* the text card's colours and alignment, and how the pictures sit; only the values set are kept, nothing set saves as null */
const slideStyle = z
  .object({
    cardColor: slideColor,
    kickerColor: slideColor,
    titleColor: slideColor,
    bodyColor: slideColor,
    buttonColor: slideColor,
    buttonTextColor: slideColor,
    kickerAlign: slideAlign,
    titleAlign: slideAlign,
    bodyAlign: slideAlign,
    /* older banners: one alignment for the whole card */
    align: slideAlign,
    imageFit: pictureFit,
    mobileImageFit: pictureFit,
    imagePosition: picturePosition,
    mobileImagePosition: picturePosition,
    fillColor: slideColor,
    /* only "true" is kept: a banner without it has its card */
    noCard: z.boolean().nullish().transform((b) => b || undefined),
  })
  .nullish()
  .transform((v) => {
    if (!v) return null;
    const kept = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) as HeroSlideStyle;
    return Object.keys(kept).length ? kept : null;
  });

export const heroSlideInput = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("image"),
    image: pictureUrl.min(1, "Add the picture for computers."),
    mobileImage: optionalPicture,
    alt: optionalText(200),
    href: link.nullish().or(z.literal("")).transform((s) => s || null),
    hidden,
    /* optional text card on the banner; the home page shows it only when `title` is set */
    /* generous caps only to stop runaway pastes; the card scrolls when the words are long */
    kicker: longText(200, "Keep the small line under 200 characters."),
    title: longText(300, "Keep the heading under 300 characters."),
    body: longText(2000, "Keep the text under 2,000 characters."),
    cta: longText(80, "Keep the button label under 80 characters."),
    ctaHref: link.nullish().or(z.literal("")).transform((s) => s || null),
    style: slideStyle,
  })
    /* a button with nowhere to go would look clickable and do nothing, so it's rejected
       (rather than silently dropped) and the admin sees why next to the field */
    .refine((v) => !v.cta || !!(v.ctaHref || v.href), { path: ["ctaHref"], message: "Add a link for the button, or leave the button label empty." }),
]);

/* ---------- promo deals ---------- */

export const promoDealInput = z
  .object({
    name: required(120, "Enter the product name."),
    href: sitePath,
    art,
    color,
    image: optionalPicture,
    was: optionalMoney,
    now: money("Enter the promo price.").refine((n) => n > 0, "Enter the promo price."),
    offer: optionalText(80),
    unit: required(120, "Enter the quantity or pack, such as 100 cards."),
    active: z.boolean().default(true),
  })
  .refine((v) => v.was === null || v.was > v.now, { path: ["was"], message: "The normal price should be higher than the promo price." });

/* ---------- promo codes ---------- */

/* an ISO date-time, or a plain date (Ghana is on UTC): a start date means the start of
   that day, an end date the end of it */
const dateTime = (edge: "start" | "end") =>
  z
    .union([z.iso.datetime({ offset: true }), z.iso.date()])
    .nullish()
    .or(z.literal(""))
    .transform((s) =>
      !s ? null : s.length === 10 ? new Date(`${s}T${edge === "start" ? "00:00:00.000" : "23:59:59.999"}Z`) : new Date(s),
    );

export const promoCodeInput = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,30}$/, "Use 3 to 30 letters, numbers, - or _"),
    description: text(200).nullish().transform((s) => s ?? ""),
    type: z.enum(["percent", "fixed"]),
    value: money("Enter the discount").refine((n) => n > 0, "Enter the discount"),
    minSubtotal: optionalMoney.transform((n) => n ?? 0),
    maxUses: z.number().int().positive().max(1_000_000).nullish().transform((n) => n ?? null),
    startsAt: dateTime("start"),
    endsAt: dateTime("end"),
    active: z.boolean().default(true),
  })
  .refine((v) => v.type !== "percent" || v.value <= 100, { path: ["value"], message: "A percentage can't be more than 100." })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, { path: ["endsAt"], message: "The end must be after the start." });

/* ---------- training ---------- */

export const trainingInput = z.object({
  title: required(120, "Give the course a name."),
  description: text(4000).nullish().transform((s) => s ?? ""),
  price: money("Enter the price, or 0 for free."),
  duration: required(80, "Enter how long it runs, such as 6 weeks."),
  period: required(200, "Enter when it runs."),
  seats: z.number().int().nonnegative().max(100_000).nullish().transform((n) => n ?? null),
  open: z.boolean().default(true),
});

export const APPLICATION_STATUSES = ["new", "contacted", "enrolled", "declined"] as const;

export const applicationFilter = z.object({
  courseId: z.uuid().optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
});
export const applicationStatusInput = z.object({ status: z.enum(APPLICATION_STATUSES) });

export const TRAINING_LEVELS = ["Complete beginner", "Some experience", "Already working in design or print"] as const;

export const trainingApplicationInput = z.object({
  courseId: z.string().trim().min(1, "Choose a course").max(100),
  name: required(120, "Enter your name"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{9,20}$/, "Enter a phone number"),
  email: z.email("Enter a valid email address").max(200).nullish().or(z.literal("")).transform((s) => s || null),
  level: z.enum(TRAINING_LEVELS, { error: "Choose your experience" }),
  message: optionalText(2000),
});

/* ---------- contact messages ---------- */

export const MESSAGE_STATUSES = ["new", "replied", "closed"] as const;

export const messageFilter = z.object({ status: z.enum(MESSAGE_STATUSES).optional() });
export const messageStatusInput = z.object({ status: z.enum(MESSAGE_STATUSES) });

export const contactInput = z.object({
  name: required(120, "Enter your name"),
  email: z.email("Enter a valid email address").max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{9,20}$/, "Enter a phone number")
    .nullish()
    .or(z.literal(""))
    .transform((s) => s || null),
  subject: required(120, "Choose a subject"),
  message: required(5000, "Write your message"),
});

/* ---------- settings ---------- */

const NETWORKS = ["facebook", "instagram", "tiktok", "x", "youtube", "linkedin", "whatsapp"] as const satisfies readonly SocialNetwork[];

export const promoPageInput = z.object({
  title: required(120, "Give the sale a title"),
  intro: text(600),
  endsOn: z.union([z.iso.date({ error: "Pick a date" }), z.literal("")]),
  image: pictureUrl.or(z.literal("")).default(""),
  imageFit: pictureFit,
  imagePosition: picturePosition,
  fillColor: slideColor,
  blockImage: pictureUrl.or(z.literal("")).optional(),
  blockPosition: picturePosition,
});

/* the Shop page (/ready-made) banner; an empty image means the stock photo */
export const shopPageInput = z.object({
  image: optionalPicture.transform((s) => s ?? undefined),
  title: required(80, "Give the Shop page a heading"),
  intro: text(300),
});

export const settingSchemas: { [K in SettingKey]: ZodType<SiteSettings[K]> } = {
  contact: z.object({
    phone: required(30, "Enter the main phone number."),
    altPhone: text(30),
    whatsapp: z
      .string()
      .trim()
      .regex(/^\d{9,15}$/, "Enter the WhatsApp number with the country code and digits only, such as 233206800707."),
    email: z.union([z.email("Enter a valid email address."), z.literal("")]),
    location: text(120),
    hours: z
      .array(text(120))
      .max(14)
      .transform((h) => h.filter(Boolean)),
    mapQuery: required(200, "Enter the address or place to show on the map."),
  }),
  socials: z
    .array(
      z.object({
        network: z.enum(NETWORKS),
        url: z.union([z.literal(""), z.string().trim().max(300).regex(/^https?:\/\//, "Start the address with https://")]),
      }),
    )
    .max(NETWORKS.length)
    .refine((list) => new Set(list.map((s) => s.network)).size === list.length, "Each network can only be listed once.")
    .transform((list) => list.filter((s) => s.url)),
  promo_page: promoPageInput,
  shop_page: shopPageInput,
  photo_defaults: z.object({
    shape: z.enum(["square", "portrait", "landscape"]),
    fit: z.enum(["contain", "cover"]),
  }),
  rush_order: z.object({
    rate: z.number().min(0, "Use a share between 0 and 1, such as 0.2").max(1, "Use a share between 0 and 1, such as 0.2"),
    timing: required(200, "Say how fast a rush order is ready."),
  }),
};

export const SETTING_KEYS = Object.keys(settingSchemas) as SettingKey[];
export const isSettingKey = (k: string): k is SettingKey => (SETTING_KEYS as string[]).includes(k);

/* ---------- delivery options ---------- */

export const deliveryOptionInput = z
  .object({
    label: required(80, "Enter the name"),
    timing: required(200, "Say when it arrives"),
    fee: money("Enter the fee, or 0 for free"),
    active: z.boolean(),
  })
  .partial();

/* ---------- reorder ---------- */

/* PUT .../order: ids must be every row of the list, in the new order */
export async function saveOrder(
  table: Parameters<typeof isFullOrder>[0],
  ids: string[],
  setPositions: (ids: string[], tx: Tx) => Promise<void>,
) {
  await db.transaction(async (tx) => {
    if (!(await isFullOrder(table, ids, tx)))
      throw unprocessable("The list has changed since this page was opened. Reload it and try again.");
    await setPositions(ids, tx);
  });
}
