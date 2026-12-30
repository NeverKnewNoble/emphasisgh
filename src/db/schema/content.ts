import type { ArtKind } from "@/types/art";
import type { HeroSlideStyle } from "@/types/home";
import { boolean, index, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, money, updatedAt } from "./columns";
import { applicationStatus, heroSlideKind, messageStatus } from "./enums";
import { users } from "./users";

/* Home page hero banners (types/home.ts HeroSlide), uploaded on the admin Home page */
export const heroSlides = pgTable("hero_slides", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: heroSlideKind("kind").notNull(),
  position: integer("position").notNull().default(0),
  hidden: boolean("hidden").default(false).notNull(),
  href: text("href"),
  image: text("image"),
  mobileImage: text("mobile_image"),
  alt: text("alt"),
  /* optional text card on the banner: small line, heading, text and button label (shown when title is set) */
  kicker: text("kicker"),
  title: text("title"),
  body: text("body"),
  cta: text("cta"),
  /* where the button goes; empty means the banner's own link */
  ctaHref: text("cta_href"),
  /* colours of the card, its words and button, and how the words line up; empty means the navy defaults */
  style: jsonb("style").$type<HeroSlideStyle>(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* /sale and the home page "on sale" row (types/site.ts PromoDeal) */
export const promoDeals = pgTable("promo_deals", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  href: text("href").notNull(),
  art: text("art").$type<ArtKind>().notNull(),
  color: text("color"),
  image: text("image"),
  was: money("was"),
  now: money("now").notNull(),
  /* e.g. "Buy 10, get 2 free"; "30% off" is worked out when empty */
  offer: text("offer"),
  /* e.g. "100 cards, classic matte" */
  unit: text("unit").notNull(),
  active: boolean("active").default(true).notNull(),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* /training (types/site.ts TrainingSession) */
export const trainingCourses = pgTable("training_courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  price: money("price").notNull(),
  duration: text("duration").notNull(),
  period: text("period").notNull(),
  /* places left; empty hides it */
  seats: integer("seats"),
  open: boolean("open").default(true).notNull(),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* The "Apply" form on /training */
export const trainingApplications = pgTable(
  "training_applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id").references(() => trainingCourses.id, { onDelete: "set null" }),
    /* copied so the application still reads right if the course is removed */
    courseTitle: text("course_title").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    /* "Complete beginner" | "Some experience" | "Already working in design or print" */
    level: text("level").notNull(),
    message: text("message"),
    status: applicationStatus("status").default("new").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("training_applications_course_idx").on(t.courseId, t.createdAt)],
);

/* The "Send a message" form on /contact */
export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: messageStatus("status").default("new").notNull(),
  createdAt: createdAt(),
});

/* One row per setting; the value is typed by key (see SiteSettings in @/types/db/settings) */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
});
