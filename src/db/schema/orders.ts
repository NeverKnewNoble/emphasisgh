import type { ArtKind } from "@/types/art";
import type { CartLineOption } from "@/types/cart";
import type { Selection } from "@/types/product";
import { sql } from "drizzle-orm";
import {
  boolean, date, doublePrecision, index, integer, jsonb, pgSequence, pgTable, primaryKey, text, timestamp, uuid,
} from "drizzle-orm/pg-core";
import { products } from "./catalog";
import { promoCodes } from "./checkout";
import { createdAt, money, updatedAt } from "./columns";
import {
  deliveryMethod, fulfilment, lineKind, orderStatus, paymentMethod, paymentProvider, paymentStatus,
} from "./enums";
import { readyItemSizes, readyItems } from "./ready";
import { uploads } from "./uploads";
import { users } from "./users";

/* EMF-24200, EMF-24201 … (sample orders end at EMF-24131) */
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 24200 });

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique().default(sql`('EMF-' || nextval('order_number_seq'))`),
    /* empty for guest checkout */
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),

    /* "Your details", copied so the order keeps them if the profile changes */
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email"),
    customerBusiness: text("customer_business"),

    /* "Pickup or delivery" */
    deliveryMethod: deliveryMethod("delivery_method").notNull(),
    fulfilment: fulfilment("fulfilment").notNull(),
    street: text("street"),
    city: text("city"),
    gps: text("gps"), // Ghana Post GPS code, e.g. GA-123-4567
    landmark: text("landmark"),

    /* "When do you need it?" */
    rush: boolean("rush").default(false).notNull(),

    /* money, all worked out on the server at checkout */
    subtotal: money("subtotal").notNull(),
    rushFee: money("rush_fee").notNull().default(0),
    deliveryFee: money("delivery_fee").notNull().default(0),
    discount: money("discount").notNull().default(0),
    total: money("total").notNull(),
    promoCodeId: uuid("promo_code_id").references(() => promoCodes.id, { onDelete: "set null" }),
    promoCode: text("promo_code"),

    /* how the customer chose to pay, and the latest result */
    paymentMethod: paymentMethod("payment_method").notNull(),
    paymentStatus: paymentStatus("payment_status").default("pending").notNull(),

    status: orderStatus("status").default("new").notNull(),
    /* "Order notes" at checkout */
    customerNote: text("customer_note"),
    /* expected ready or delivery date */
    dueOn: date("due_on"),

    placedAt: timestamp("placed_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_status_idx").on(t.status, t.placedAt),
    index("orders_user_idx").on(t.userId, t.placedAt),
    index("orders_phone_idx").on(t.customerPhone),
    index("orders_payment_idx").on(t.paymentStatus),
  ],
);

/* One line of an order, copied from the cart line at checkout */
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    kind: lineKind("kind").notNull(),
    /* links back, kept empty if the product is deleted later */
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    readyItemId: uuid("ready_item_id").references(() => readyItems.id, { onDelete: "set null" }),
    readySizeId: uuid("ready_size_id").references(() => readyItemSizes.id, { onDelete: "set null" }),

    /* snapshot, so the order reads the same forever */
    productCode: text("product_code"),
    name: text("name").notNull(),
    href: text("href").notNull(),
    art: text("art").$type<ArtKind>().notNull(),
    color: text("color"),
    image: text("image"),
    unitLabel: text("unit_label").notNull(),
    selection: jsonb("selection").$type<Selection>().notNull().default({}),
    /* readable options, e.g. [{ label: "Paper", value: "170gsm silk" }] */
    options: jsonb("options").$type<CartLineOption[]>().notNull().default([]),

    quantity: integer("quantity").notNull(),
    /* unit price with options, before the quantity discount */
    basePrice: money("base_price").notNull(),
    /* price break applied, 0–1 */
    tierDiscount: doublePrecision("tier_discount").notNull().default(0),
    unitPrice: money("unit_price").notNull(),
    lineTotal: money("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)],
);

/* Design files sent with a line */
export const orderItemFiles = pgTable(
  "order_item_files",
  {
    orderItemId: uuid("order_item_id").notNull().references(() => orderItems.id, { onDelete: "cascade" }),
    uploadId: uuid("upload_id").notNull().references(() => uploads.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.orderItemId, t.uploadId] })],
);

/* Status history and staff notes (types/admin.ts AdminOrderEvent) */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatus("status").notNull(),
    note: text("note"),
    /* staff member, or empty for the customer / the system */
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    /* "Customer", "Esi (studio)", "Paystack" */
    actorName: text("actor_name").notNull(),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.at)],
);

/* Each payment attempt: Paystack charges and payments staff record by hand */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    provider: paymentProvider("provider").notNull(),
    method: paymentMethod("method").notNull(),
    /* Paystack reference, or "MANUAL-…" for staff entries */
    reference: text("reference").notNull().unique(),
    amount: money("amount").notNull(),
    currency: text("currency").notNull().default("GHS"),
    status: paymentStatus("status").default("pending").notNull(),
    /* e.g. "mobile_money", "card" as Paystack reports it */
    channel: text("channel"),
    /* the verified provider response, for disputes */
    providerPayload: jsonb("provider_payload").$type<Record<string, unknown>>(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    recordedBy: uuid("recorded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("payments_order_idx").on(t.orderId)],
);
