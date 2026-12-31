import type { ArtKind } from "@/types/art";
import type { CategoryHighlight } from "@/types/catalog";
import type { CustomSize, QuantityTier, Spec, StorySection } from "@/types/product";
import {
  boolean, doublePrecision, index, integer, jsonb, pgSequence, pgTable, primaryKey, real, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, money, updatedAt } from "./columns";
import { optionDisplay, publishState } from "./enums";

/* Category → groups ("sections" in the admin) → products, e.g. Clothing & bags → Clothing → T-shirts */
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /* longer title for the category page heading */
  title: text("title").notNull(),
  intro: text("intro").notNull().default(""),
  art: text("art").$type<ArtKind>().notNull(),
  color: text("color"),
  tone: text("tone").notNull(),
  /* uploaded category picture; the drawing is shown when empty */
  image: text("image"),
  /* CSS object-position for the picture in the menus */
  imagePosition: text("image_position"),
  /* the large tiles in the category page header */
  highlights: jsonb("highlights").$type<CategoryHighlight[]>().notNull().default([]),
  visible: boolean("visible").default(true).notNull(),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const categoryGroups = pgTable(
  "category_groups",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /* last link in the sidebar, e.g. "Shop all clothing" */
    allLabel: text("all_label").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [uniqueIndex("category_groups_slug_uq").on(t.categoryId, t.slug)],
);

/* A menu item inside a group, e.g. Banners → "Backdrop banners". With one published product it
   opens that product; with two or more, /shop/{category}/{slug} lists them (types/catalog.ts ProductType). */
export const productTypes = pgTable(
  "product_types",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").references(() => categoryGroups.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /* shown under the name on its list page */
    intro: text("intro").notNull().default(""),
    picture: text("picture"),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("product_types_path_uq").on(t.categoryId, t.slug), index("product_types_group_idx").on(t.groupId)],
);

/* EMF-7001, EMF-7002 … for new products; seeded products keep their existing codes */
export const productCodeSeq = pgSequence("product_code_seq", { startWith: 7001 });

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique().default(sql`('EMF-' || nextval('product_code_seq'))`),
    categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
    groupId: uuid("group_id").references(() => categoryGroups.id, { onDelete: "set null" }),
    /* the menu item it is listed under (productHref in utils/product.ts builds its address) */
    typeId: uuid("type_id").references(() => productTypes.id, { onDelete: "set null" }),
    /* web address: /shop/{category.slug}/{slug}, or /shop/{category}/{type}/{slug} when its type has 2+ products */
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /* "description" in the admin, "summary" on the product page */
    summary: text("summary").notNull().default(""),
    badges: jsonb("badges").$type<string[]>().notNull().default([]),
    /* price for one unit before options and quantity discounts */
    unitPrice: money("unit_price").notNull(),
    /* singular, e.g. "shirt", "card" */
    unitLabel: text("unit_label").notNull().default("piece"),
    /* smallest quantity that can be ordered */
    minQuantity: integer("min_quantity").notNull().default(1),
    tiers: jsonb("tiers").$type<QuantityTier[]>().notNull().default([{ qty: 1, discount: 0 }]),
    highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
    storyTitle: text("story_title").notNull().default(""),
    story: jsonb("story").$type<StorySection[]>().notNull().default([]),
    specs: jsonb("specs").$type<Spec[]>().notNull().default([]),
    turnaround: text("turnaround").notNull().default(""),
    /* shoppers may type their own size, priced by area; null = standard sizes only */
    customSize: jsonb("custom_size").$type<CustomSize>(),
    art: text("art").$type<ArtKind>().notNull(),
    color: text("color"),
    status: publishState("status").default("draft").notNull(),
    position: integer("position").notNull().default(0),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("products_path_uq").on(t.categoryId, t.slug),
    index("products_status_idx").on(t.status),
    index("products_group_idx").on(t.groupId),
    /* search box: trigram index on the name (needs: CREATE EXTENSION pg_trgm) */
    index("products_name_trgm_idx").using("gin", t.name.op("gin_trgm_ops")),
  ],
);

/* Photos uploaded in the product editor, already fitted to the shop photo size */
export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

/* A reusable option such as "Paper" or "Colour" (types/admin.ts VariationSet) */
export const variationSets = pgTable("variation_sets", {
  id: uuid("id").primaryKey().defaultRandom(),
  /* the selection key used on the product page and in carts, e.g. "colour", "orientation", "type".
     Not unique across sets (two "size" sets can exist), but unique within one product. */
  key: text("key").notNull(),
  name: text("name").notNull(),
  display: optionDisplay("display").notNull(),
  /* shoppers must pick a choice before buying */
  required: boolean("required").default(false).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* types/product.ts OptionChoice */
export const variationChoices = pgTable(
  "variation_choices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    setId: uuid("set_id").notNull().references(() => variationSets.id, { onDelete: "cascade" }),
    /* choice id inside the set, e.g. "white", "both" */
    key: text("key").notNull(),
    label: text("label").notNull(),
    detail: text("detail"),
    hex: text("hex"),
    priceDelta: money("price_delta").notNull().default(0),
    priceFactor: doublePrecision("price_factor").notNull().default(1),
    recommended: boolean("recommended").default(false).notNull(),
    /* print size in inches, landscape way round (w ≥ h) */
    sizeW: real("size_w"),
    sizeH: real("size_h"),
    position: integer("position").notNull().default(0),
  },
  (t) => [uniqueIndex("variation_choices_key_uq").on(t.setId, t.key)],
);

/* Which variation sets a product uses, in display order */
export const productVariations = pgTable(
  "product_variations",
  {
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    setId: uuid("set_id").notNull().references(() => variationSets.id, { onDelete: "restrict" }),
    position: integer("position").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.productId, t.setId] }), index("product_variations_set_idx").on(t.setId)],
);
