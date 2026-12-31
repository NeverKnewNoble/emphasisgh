import type { ArtKind } from "@/types/art";
import type { ReadyColor } from "@/types/site";
import { boolean, index, integer, jsonb, pgTable, real, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, money, updatedAt } from "./columns";

/* A tile on the Shop page, under a group heading (types/site.ts ReadySection) */
export const readySections = pgTable(
  "ready_sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    /* heading the tile sits under, e.g. "Clothing" */
    group: text("group").notNull(),
    picture: text("picture"),
    position: integer("position").notNull().default(0),
    visible: boolean("visible").default(true).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("ready_sections_position_idx").on(t.position)],
);

/* A finished product sold as it is, on /ready-made (types/site.ts ReadyItem) */
export const readyItems = pgTable(
  "ready_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    price: money("price").notNull(),
    /* earlier price, shown struck through */
    was: money("was"),
    /* photo URLs; the first is the main one */
    images: jsonb("images").$type<string[]>().notNull().default([]),
    art: text("art").$type<ArtKind>().notNull(),
    color: text("color"),
    /* filter chip group, e.g. "T-shirts" */
    tag: text("tag"),
    /* the Shop page tile it is listed under */
    sectionId: uuid("section_id").references(() => readySections.id, { onDelete: "set null" }),
    /* colours it comes in, each with an optional photo */
    colors: jsonb("colors").$type<ReadyColor[]>().notNull().default([]),
    /* e.g. "Only 4 left" */
    stockNote: text("stock_note"),
    soldOut: boolean("sold_out").default(false).notNull(),
    active: boolean("active").default(true).notNull(),
    /* also shown in "Ready to buy" on the home page */
    featured: boolean("featured").default(false).notNull(),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("ready_items_active_idx").on(t.active, t.position)],
);

export const readyItemSizes = pgTable(
  "ready_item_sizes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id").notNull().references(() => readyItems.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    sizeW: real("size_w"),
    sizeH: real("size_h"),
    priceDelta: money("price_delta").notNull().default(0),
    soldOut: boolean("sold_out").default(false).notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("ready_item_sizes_item_idx").on(t.itemId)],
);
