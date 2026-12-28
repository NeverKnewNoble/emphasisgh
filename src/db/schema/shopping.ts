import type { Selection } from "@/types/product";
import { index, integer, jsonb, pgTable, primaryKey, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { products } from "./catalog";
import { createdAt, updatedAt } from "./columns";
import { designState, lineKind } from "./enums";
import { readyItemSizes, readyItems } from "./ready";
import { uploads } from "./uploads";
import { users } from "./users";

/* Cart of a signed-in shopper. Guests keep the cart in localStorage (utils/cart.ts) and it is
   merged in here when they sign in. Prices are never stored: they are worked out from the product. */
export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /* same product + same options = one line (types/cart.ts CartLine.id) */
    lineKey: text("line_key").notNull(),
    kind: lineKind("kind").notNull(),
    productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }),
    readyItemId: uuid("ready_item_id").references(() => readyItems.id, { onDelete: "cascade" }),
    readySizeId: uuid("ready_size_id").references(() => readyItemSizes.id, { onDelete: "set null" }),
    /* set key → choice key */
    selection: jsonb("selection").$type<Selection>().notNull().default({}),
    quantity: integer("quantity").notNull(),
    /* uploads.id of design files picked on the product page */
    fileIds: jsonb("file_ids").$type<string[]>().notNull().default([]),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("cart_items_line_uq").on(t.userId, t.lineKey)],
);

/* /account/favourites */
export const favourites = pgTable(
  "favourites",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

/* /account/designs (types/account.ts SavedDesign) */
export const savedDesigns = pgTable(
  "saved_designs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    state: designState("state").default("draft").notNull(),
    /* the design file or approved proof */
    uploadId: uuid("upload_id").references(() => uploads.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("saved_designs_user_idx").on(t.userId)],
);
