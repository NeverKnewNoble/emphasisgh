import { boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, money, updatedAt } from "./columns";
import { deliveryMethod, discountType } from "./enums";

/* Pickup / Delivery in Accra / Delivery outside Accra (sampleData DELIVERY_OPTIONS).
   The fee is read from here at checkout, never from the browser. */
export const deliveryOptions = pgTable("delivery_options", {
  id: deliveryMethod("id").primaryKey(),
  label: text("label").notNull(),
  timing: text("timing").notNull(),
  fee: money("fee").notNull().default(0),
  active: boolean("active").default(true).notNull(),
  position: integer("position").notNull().default(0),
  updatedAt: updatedAt(),
});

/* "Have a promo code?" in the cart */
export const promoCodes = pgTable("promo_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  /* stored upper-case */
  code: text("code").notNull().unique(),
  description: text("description").notNull().default(""),
  type: discountType("type").notNull(),
  /* percent: 0–100; fixed: cedis off the subtotal */
  value: money("value").notNull(),
  minSubtotal: money("min_subtotal").notNull().default(0),
  /* empty: no limit */
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  active: boolean("active").default(true).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
