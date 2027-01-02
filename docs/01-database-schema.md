# EmphasisGH: database schema (PostgreSQL + Drizzle ORM)

> **Authentication moved to Better Auth (December 2026).** Sign-in, sessions, password hashing and reset
> tokens are now handled by Better Auth (`src/app/api/_lib/betterAuth.ts`), not by our own code. Where this
> document says otherwise, the code wins:
> - `users` lost `password_hash` and `email_verified_at`; it gained `email_verified` and `image`.
> - Passwords (still Argon2id) live in the new `accounts` table (`provider_id = 'credential'`); Google sign-ins add a `google` row.
> - `sessions` holds Better Auth's token; the cookie is `emf.session_token`, signed with `BETTER_AUTH_SECRET`.
> - `password_reset_tokens` was replaced by Better Auth's `verifications` table (reset and staff-invite links).
> - Migrations `0002_better_auth` (copies the old hashes over) and `0003_drop_old_auth`.


This document turns the data the UI already uses (see `src/types/*` and `src/utils/sampleData.ts`) into PostgreSQL tables, written with Drizzle ORM. It also lists the Drizzle query functions (the data-access layer) that the services in [03-service-functions.md](03-service-functions.md) call.

Layers, from the bottom up:

```
PostgreSQL
  └─ src/db/schema/*        tables, enums, relations (this document)
      └─ src/db/queries/*   Drizzle query functions: read and write rows, no business rules (this document)
          └─ src/server/services/*   business rules: pricing, checkout, auth, payments (03)
              └─ src/app/api/**/route.ts   HTTP: parse, check auth, call a service, reply (02)
```

Server Components call services directly. Client Components call the API routes.

---

## 1. Packages and setup

> **Status: built.** Everything in this document is implemented in `src/db/` and `drizzle/`. The code there is the source of truth; this section records how it is set up.

```bash
yarn add drizzle-orm@^0.45 postgres server-only @node-rs/argon2
yarn add -D drizzle-kit tsx
```

- `drizzle-orm` 0.45.x (current stable), classic `relations()` API. Drizzle 1.0 is still in beta and changes how relations are written.
- `postgres` (postgres.js) is the driver, connecting to **Neon** over TCP. It supports interactive transactions and `SELECT … FOR UPDATE`, which checkout and payments need. (`drizzle-orm/neon-http` does not support interactive transactions, so don't switch to it.)
- `@node-rs/argon2` hashes passwords (the seed uses it for the owner account; `authService` will too).
- Environment files are loaded with `loadEnvConfig` from `@next/env`, which ships with Next, so there is no dotenv.

### Environment (`.env.local`, see `.env.example`)

```bash
# Neon "Pooled connection": used by the app
DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/emphasisgh?sslmode=require
# Same with pooling off: used by drizzle-kit migrations
DATABASE_URL_UNPOOLED=postgresql://USER:PASSWORD@ep-xxxx.REGION.aws.neon.tech/emphasisgh?sslmode=require
SEED_OWNER_NAME=Owner
SEED_OWNER_EMAIL=
SEED_OWNER_PASSWORD=
SEED_SAMPLE_ORDERS=0
```

### `drizzle.config.ts` (project root)

```ts
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd());
/* Migrations need Neon's direct (unpooled) connection; the app uses the pooled one */
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
```

### Scripts (`package.json`)

```json
{
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "db:studio": "drizzle-kit studio",
  "db:seed": "tsx src/db/seed.ts"
}
```

Use `generate` + `migrate` (SQL files checked into `drizzle/`), not `push`. After changing a schema file: `yarn db:generate --name=<what-changed>`, review the SQL, then `yarn db:migrate`.

Migrations so far:

| File | What |
| --- | --- |
| `drizzle/0000_extensions.sql` | Hand-written: `CREATE EXTENSION pg_trgm` (search) and `pgcrypto`. Must run before the tables. |
| `drizzle/0001_init.sql` | Generated: every enum, sequence, table, index and foreign key below. |
| `drizzle/0002_better_auth.sql` | Better Auth tables. |
| `drizzle/0003_drop_old_auth.sql` | Drops the sign-in columns and table Better Auth replaced. |
| `drizzle/0004_picture_banners.sql`, `0005_banners_only.sql` | Every home page slide is a picture banner. |
| `drizzle/0006_custom_sizes.sql` | `products.custom_size`. |
| `drizzle/0007_banner_text.sql`, `0008_banner_button_link.sql`, `0009_banner_style.sql` | Banner words, button link and `style`. |
| `drizzle/0010_avatar_uploads.sql` | `avatar_image` upload kind. |
| `drizzle/0011_shop_sections.sql` | `ready_sections` for the Shop page. |
| `drizzle/0013_product_video.sql` | `products.video_url` and the `product_video` upload kind. 0012 is the product types migration, on its own branch. |
| `drizzle/0014_category_banner.sql` | `categories.banner_image` and `categories.banner_color`. |

### `src/db/index.ts`: the client

```ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
/* prepare: false because Neon's pooled endpoint (PgBouncer) doesn't keep prepared statements */
const client = globalForDb.pg ?? postgres(url, { max: 10, prepare: false, ssl: "require" });
if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0] | DB;
export const closeDb = () => client.end();
```

`index.ts` is **not** marked `server-only`, because the seed script runs it under tsx, where `server-only` throws. The guard is on every file in `src/db/queries/` instead, so a client component that imports a query fails the build.

---

## 2. Folder layout

```
src/db/
  index.ts                 the client (above)
  schema/
    index.ts               re-exports every file below
    columns.ts             shared column helpers (money, timestamps)
    enums.ts               every pgEnum
    users.ts               users, sessions, password_reset_tokens
    uploads.ts             uploads (files in object storage)
    catalog.ts             categories, category_groups, products, product_images,
                           variation_sets, variation_choices, product_variations
    ready.ts               ready_items, ready_item_sizes
    shopping.ts            cart_items, favourites, saved_designs
    checkout.ts            delivery_options, promo_codes
    orders.ts              orders, order_items, order_item_files, order_events, payments
    content.ts             hero_slides, promo_deals, training_courses,
                           training_applications, contact_messages, site_settings
    relations.ts           every relations() block
  queries/
    users.ts  catalog.ts  variations.ts  ready.ts  shopping.ts
    checkout.ts  orders.ts  payments.ts  content.ts  uploads.ts  search.ts
  types.ts                 $inferSelect / $inferInsert row types for every table
  load-env.ts              loads .env.local for scripts (import it first)
  seed-data.ts             pure mapping from sampleData.ts to rows (no database)
  seed.ts                  inserts those rows
drizzle/                   SQL migrations
```

---

## 3. Design decisions

| Decision | Why |
| --- | --- |
| `uuid` primary keys everywhere; human ids in their own column (`products.code` = `EMF-1001`, `orders.number` = `EMF-24131`) | URLs and the UI keep the short codes they show today; ids never leak row counts. |
| Money is `numeric(12,2)` read as a JS `number` through the `money` column type | No float rounding in the database, and the code keeps using plain numbers as `utils/pricing.ts` does. |
| `art` (the product drawing) is a `text` column typed as `ArtKind` | New drawings are added in code often; a Postgres enum would need a migration each time. |
| Small lists that are always read and saved together are `jsonb` (`tiers`, `specs`, `story`, `highlights`, `badges`, ready-item `images`) | The admin edits them as one block and the product page reads them as one block. They are never filtered on. |
| Variations are real tables (`variation_sets` → `variation_choices`, linked to products by `product_variations`) | The admin manages them as reusable sets (`/admin/variations`) and the server must price orders from them, so they have to be trusted rows, not copies inside each product. |
| Orders copy the product name, options and prices into `order_items` | An order must still read correctly after a product is renamed, repriced or deleted. |
| Customers and staff share one `users` table with a `role` | One sign-in system and one sessions table. Admin routes check `role in ('staff','owner')`. |
| Guest checkout is allowed (`orders.user_id` is nullable) | The checkout page works without signing in today. |
| Settings that are one object each (contact details, socials, promo page, photo size, rush order) live in `site_settings` as typed `jsonb` | Replaces the `SiteContent` localStorage store one key at a time. |
| Files (design uploads, product photos, slide pictures) live in object storage (Cloudflare R2, S3 or Vercel Blob); the database keeps the URL and an `uploads` row | Postgres should not hold images or videos. |

Status mapping between the two order views:

| `orders.status` (admin) | Customer sees (`/account/orders`) |
| --- | --- |
| `new` | `received`, "Order received" |
| `proof` | "Proof sent" |
| `printing` | "Printing" |
| `ready` | "Ready for pickup" or "Out for delivery" |
| `completed` | "Picked up" or "Delivered" |
| `cancelled` | "Cancelled" (add this to `OrderStatus` in `types/account.ts`) |

---

## 4. Entity overview

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ cart_items : has
  users ||--o{ favourites : has
  users ||--o{ saved_designs : has
  users ||--o{ orders : places
  categories ||--o{ category_groups : has
  categories ||--o{ products : has
  category_groups ||--o{ products : has
  products ||--o{ product_images : has
  products ||--o{ product_variations : uses
  variation_sets ||--o{ product_variations : "used by"
  variation_sets ||--o{ variation_choices : has
  ready_items ||--o{ ready_item_sizes : has
  orders ||--o{ order_items : has
  orders ||--o{ order_events : has
  orders ||--o{ payments : has
  order_items ||--o{ order_item_files : has
  uploads ||--o{ order_item_files : "attached as"
  promo_codes ||--o{ orders : "applied to"
  training_courses ||--o{ training_applications : receives
```

---

## 5. Schema files

### `schema/columns.ts`

```ts
import { customType, timestamp } from "drizzle-orm/pg-core";

/* numeric(12,2) in the database, number in TypeScript */
export const money = customType<{ data: number; driverData: string }>({
  dataType: () => "numeric(12, 2)",
  fromDriver: (value) => Number(value),
  toDriver: (value) => value.toFixed(2),
});

export const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date());
```

### `schema/enums.ts`

```ts
import { pgEnum } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["customer", "staff", "owner"]);
export const publishState = pgEnum("publish_state", ["published", "draft"]);
/* types/product.ts OptionDisplay */
export const optionDisplay = pgEnum("option_display", ["swatch", "pill", "card", "shape", "material", "select"]);
/* a cart or order line is a made-to-order product or a ready-made item */
export const lineKind = pgEnum("line_kind", ["product", "ready"]);
/* types/admin.ts AdminOrderStatus, in workflow order */
export const orderStatus = pgEnum("order_status", ["new", "proof", "printing", "ready", "completed", "cancelled"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "failed", "refunded"]);
/* types/checkout.ts PaymentMethod */
export const paymentMethod = pgEnum("payment_method", ["momo", "card", "cash"]);
export const paymentProvider = pgEnum("payment_provider", ["paystack", "manual"]);
export const fulfilment = pgEnum("fulfilment", ["pickup", "delivery"]);
/* types/product.ts DeliveryMethod */
export const deliveryMethod = pgEnum("delivery_method", ["pickup", "accra", "outside"]);
export const designState = pgEnum("design_state", ["draft", "approved"]);
export const heroSlideKind = pgEnum("hero_slide_kind", ["showcase", "banner", "image"]);
export const heroAccent = pgEnum("hero_accent", ["cyan", "orange", "ink"]);
export const discountType = pgEnum("discount_type", ["percent", "fixed"]);
export const applicationStatus = pgEnum("application_status", ["new", "contacted", "enrolled", "declined"]);
export const messageStatus = pgEnum("message_status", ["new", "replied", "closed"]);
export const uploadKind = pgEnum("upload_kind", ["design_file", "product_image", "category_image", "slide_image", "ready_image", "deal_image", "avatar_image", "product_video"]);
```

### `schema/users.ts`

```ts
import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "./columns";
import { userRole } from "./enums";

/* Customers (types/account.ts Session) and staff (types/admin.ts AdminSession) */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /* stored lower-case */
  email: text("email").notNull().unique(),
  /* stored as +233XXXXXXXXX so "024 123 4567" and "+233241234567" match */
  phone: text("phone").unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").default("customer").notNull(),
  business: text("business"),
  /* delivery area and landmark, e.g. "East Legon, near the A&C Mall" */
  address: text("address"),
  smsUpdates: boolean("sms_updates").default(true).notNull(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  /* staff can be switched off without deleting their order history */
  disabledAt: timestamp("disabled_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* Sign-in sessions. The cookie holds a random token; only its SHA-256 is stored here. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256(token), hex
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

/* "Forgot password?" links (/auth/forgot-password) */
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: text("id").primaryKey(), // sha256(token)
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: createdAt(),
});
```

### `schema/uploads.ts`

```ts
import { boolean, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "./columns";
import { uploadKind } from "./enums";
import { users } from "./users";

/* Every file put in object storage: design files from shoppers, pictures from staff */
export const uploads = pgTable("uploads", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: uploadKind("kind").notNull(),
  /* object key in the bucket, e.g. "designs/2026/12/abc123-logo.pdf" */
  storageKey: text("storage_key").notNull().unique(),
  url: text("url").notNull(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  /* who uploaded it; empty for guests */
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  /* false until the browser confirms the upload finished */
  confirmed: boolean("confirmed").default(false).notNull(),
  createdAt: createdAt(),
});
```


### `schema/catalog.ts`

```ts
import type { ArtKind } from "@/types/art";
import type { CategoryHighlight } from "@/types/catalog";
import type { QuantityTier, Spec, StorySection } from "@/types/product";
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
  bannerImage: text("banner_image"), // wide picture behind the category page heading
  bannerColor: text("banner_color"), // "#rrggbb" behind it; black when both are empty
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

/* EMF-7001, EMF-7002 … for new products; seeded products keep their existing codes */
export const productCodeSeq = pgSequence("product_code_seq", { startWith: 7001 });

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique().default(sql`('EMF-' || nextval('product_code_seq'))`),
    categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
    groupId: uuid("group_id").references(() => categoryGroups.id, { onDelete: "set null" }),
    /* web address: /shop/{category.slug}/{slug} */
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
    videoUrl: text("video_url"), // one optional MP4 or WebM, shown after the photos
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
```

`onDelete: "restrict"` on `product_variations.set_id` means a set in use cannot be deleted; the service tells staff which products still use it.

### `schema/ready.ts`

```ts
import type { ArtKind } from "@/types/art";
import { boolean, index, integer, jsonb, pgTable, real, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, money, updatedAt } from "./columns";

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
```

### `schema/shopping.ts`

```ts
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
```

### `schema/checkout.ts`

```ts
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
```

The rush-order rate and timing are a setting (`site_settings.rush_order`), not a table.

### `schema/orders.ts`

```ts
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
```

`orders.payment_status` is a copy of the latest payment result so the orders list can filter without a join. Only `paymentsService` writes it.

### `schema/content.ts`

```ts
import type { ArtKind } from "@/types/art";
import type { HeroSlideStyle, SocialLink } from "@/types/home";
import type { ContactSettings, PhotoDefaults, PromoPage } from "@/types/site";
import { boolean, index, integer, pgTable, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { createdAt, money, updatedAt } from "./columns";
import { applicationStatus, heroAccent, heroSlideKind, messageStatus } from "./enums";
import { users } from "./users";

/* Home page hero (types/home.ts HeroSlide). One table for all three kinds; the columns a kind doesn't use stay empty. */
export const heroSlides = pgTable("hero_slides", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: heroSlideKind("kind").notNull(),
  position: integer("position").notNull().default(0),
  hidden: boolean("hidden").default(false).notNull(),
  // banner
  kicker: text("kicker"),
  title: text("title"),
  body: text("body"),
  cta: text("cta"),
  accent: heroAccent("accent"),
  art: text("art").$type<ArtKind>(),
  color: text("color"),
  // banner and image
  href: text("href"),
  image: text("image"),
  // image
  mobileImage: text("mobile_image"),
  alt: text("alt"),
  // text card colours and alignment, side colour, and fit and position of each picture (types/home.ts HeroSlideStyle)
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

/* One row per setting; the value is typed by key (see SiteSettings below) */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
});

export interface SiteSettings {
  contact: ContactSettings;
  socials: SocialLink[];
  promo_page: PromoPage;
  photo_defaults: PhotoDefaults;
  rush_order: { rate: number; timing: string };
}
export type SettingKey = keyof SiteSettings;
```

### `schema/relations.ts`

```ts
import { relations } from "drizzle-orm";
import { categories, categoryGroups, productImages, productVariations, products, variationChoices, variationSets } from "./catalog";
import { promoCodes } from "./checkout";
import { trainingApplications, trainingCourses } from "./content";
import { orderEvents, orderItemFiles, orderItems, orders, payments } from "./orders";
import { readyItemSizes, readyItems } from "./ready";
import { cartItems, favourites, savedDesigns } from "./shopping";
import { uploads } from "./uploads";
import { sessions, users } from "./users";

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  orders: many(orders),
  cartItems: many(cartItems),
  favourites: many(favourites),
  savedDesigns: many(savedDesigns),
}));
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  groups: many(categoryGroups),
  products: many(products),
}));
export const categoryGroupsRelations = relations(categoryGroups, ({ one, many }) => ({
  category: one(categories, { fields: [categoryGroups.categoryId], references: [categories.id] }),
  products: many(products),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  group: one(categoryGroups, { fields: [products.groupId], references: [categoryGroups.id] }),
  images: many(productImages),
  variations: many(productVariations),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const variationSetsRelations = relations(variationSets, ({ many }) => ({
  choices: many(variationChoices),
  products: many(productVariations),
}));
export const variationChoicesRelations = relations(variationChoices, ({ one }) => ({
  set: one(variationSets, { fields: [variationChoices.setId], references: [variationSets.id] }),
}));
export const productVariationsRelations = relations(productVariations, ({ one }) => ({
  product: one(products, { fields: [productVariations.productId], references: [products.id] }),
  set: one(variationSets, { fields: [productVariations.setId], references: [variationSets.id] }),
}));

export const readyItemsRelations = relations(readyItems, ({ many }) => ({ sizes: many(readyItemSizes) }));
export const readyItemSizesRelations = relations(readyItemSizes, ({ one }) => ({
  item: one(readyItems, { fields: [readyItemSizes.itemId], references: [readyItems.id] }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  user: one(users, { fields: [cartItems.userId], references: [users.id] }),
  product: one(products, { fields: [cartItems.productId], references: [products.id] }),
  readyItem: one(readyItems, { fields: [cartItems.readyItemId], references: [readyItems.id] }),
  readySize: one(readyItemSizes, { fields: [cartItems.readySizeId], references: [readyItemSizes.id] }),
}));
export const favouritesRelations = relations(favourites, ({ one }) => ({
  user: one(users, { fields: [favourites.userId], references: [users.id] }),
  product: one(products, { fields: [favourites.productId], references: [products.id] }),
}));
export const savedDesignsRelations = relations(savedDesigns, ({ one }) => ({
  user: one(users, { fields: [savedDesigns.userId], references: [users.id] }),
  product: one(products, { fields: [savedDesigns.productId], references: [products.id] }),
  upload: one(uploads, { fields: [savedDesigns.uploadId], references: [uploads.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  promo: one(promoCodes, { fields: [orders.promoCodeId], references: [promoCodes.id] }),
  items: many(orderItems),
  events: many(orderEvents),
  payments: many(payments),
}));
export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  files: many(orderItemFiles),
}));
export const orderItemFilesRelations = relations(orderItemFiles, ({ one }) => ({
  item: one(orderItems, { fields: [orderItemFiles.orderItemId], references: [orderItems.id] }),
  upload: one(uploads, { fields: [orderItemFiles.uploadId], references: [uploads.id] }),
}));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const trainingCoursesRelations = relations(trainingCourses, ({ many }) => ({ applications: many(trainingApplications) }));
export const trainingApplicationsRelations = relations(trainingApplications, ({ one }) => ({
  course: one(trainingCourses, { fields: [trainingApplications.courseId], references: [trainingCourses.id] }),
}));
```

### `schema/index.ts`

```ts
export * from "./enums";
export * from "./users";
export * from "./uploads";
export * from "./catalog";
export * from "./ready";
export * from "./shopping";
export * from "./checkout";
export * from "./orders";
export * from "./content";
export * from "./relations";
```

### Inferred row types

Put these next to the tables or in `src/db/types.ts`:

```ts
export type UserRow = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type ProductRow = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type OrderRow = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type NewOrderItem = typeof orderItems.$inferInsert;
// …one pair per table
```

### First migration: extensions

Add a hand-written migration before the generated one (`drizzle-kit generate --custom --name=extensions`):

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid() on older Postgres
```

---

## 6. Drizzle query functions (`src/db/queries/*`)

Rules for this layer:

- Each function does one read or one write. No pricing, permission or status-workflow rules: those belong in services.
- Every function takes an optional `tx: Tx = db` as its last argument, so a service can run several of them in one transaction.
- Every file starts with `import "server-only";`.
- Return plain rows or `db.query` results; services turn them into the UI types (`Product`, `AdminOrder`, …).

### `queries/users.ts`

```ts
import "server-only";
import { and, eq, gt, isNull, lt, or } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { passwordResetTokens, sessions, users } from "@/db/schema";

export const findUserById = (id: string, tx: Tx = db) =>
  tx.query.users.findFirst({ where: eq(users.id, id) });

/* login accepts "Email or phone number" */
export const findUserByLogin = (emailOrPhone: string, tx: Tx = db) =>
  tx.query.users.findFirst({ where: or(eq(users.email, emailOrPhone), eq(users.phone, emailOrPhone)) });

export const insertUser = async (values: typeof users.$inferInsert, tx: Tx = db) =>
  (await tx.insert(users).values(values).returning())[0];

export const updateUser = async (id: string, values: Partial<typeof users.$inferInsert>, tx: Tx = db) =>
  (await tx.update(users).set(values).where(eq(users.id, id)).returning())[0];

export const listStaff = (tx: Tx = db) =>
  tx.query.users.findMany({ where: or(eq(users.role, "staff"), eq(users.role, "owner")), orderBy: users.name });

// sessions
export const insertSession = (values: typeof sessions.$inferInsert, tx: Tx = db) => tx.insert(sessions).values(values);

/* the session and its user, if it hasn't expired and the user isn't disabled */
export async function findValidSession(id: string, tx: Tx = db) {
  const row = await tx.query.sessions.findFirst({
    where: and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())),
    with: { user: true },
  });
  return row && !row.user.disabledAt ? row : undefined;
}

export const extendSession = (id: string, expiresAt: Date, tx: Tx = db) =>
  tx.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));

export const deleteSession = (id: string, tx: Tx = db) => tx.delete(sessions).where(eq(sessions.id, id));
export const deleteUserSessions = (userId: string, tx: Tx = db) => tx.delete(sessions).where(eq(sessions.userId, userId));
export const deleteExpiredSessions = (tx: Tx = db) => tx.delete(sessions).where(lt(sessions.expiresAt, new Date()));

// password reset
export const insertResetToken = (values: typeof passwordResetTokens.$inferInsert, tx: Tx = db) =>
  tx.insert(passwordResetTokens).values(values);

export const findUsableResetToken = (id: string, tx: Tx = db) =>
  tx.query.passwordResetTokens.findFirst({
    where: and(eq(passwordResetTokens.id, id), isNull(passwordResetTokens.usedAt), gt(passwordResetTokens.expiresAt, new Date())),
  });

export const markResetTokenUsed = (id: string, tx: Tx = db) =>
  tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, id));
```

### `queries/catalog.ts`

```ts
import "server-only";
import { and, asc, count, eq, ilike, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { categories, categoryGroups, productImages, productVariations, products } from "@/db/schema";

/* ---------- categories ---------- */

export const listCategories = ({ visibleOnly = false } = {}, tx: Tx = db) =>
  tx.query.categories.findMany({
    where: visibleOnly ? eq(categories.visible, true) : undefined,
    orderBy: asc(categories.position),
    with: { groups: { orderBy: asc(categoryGroups.position) } },
  });

/* category page: the category, its groups, and each group's published products */
export const findCategoryWithProducts = (slug: string, tx: Tx = db) =>
  tx.query.categories.findFirst({
    where: eq(categories.slug, slug),
    with: {
      groups: {
        orderBy: asc(categoryGroups.position),
        with: {
          products: {
            where: eq(products.status, "published"),
            orderBy: asc(products.position),
            columns: { id: true, code: true, slug: true, name: true, art: true, color: true, unitPrice: true, unitLabel: true },
            with: { images: { limit: 1, orderBy: asc(productImages.position) } },
          },
        },
      },
    },
  });

export const findCategoryBySlug = (slug: string, tx: Tx = db) =>
  tx.query.categories.findFirst({ where: eq(categories.slug, slug) });

export const insertCategory = async (values: typeof categories.$inferInsert, tx: Tx = db) =>
  (await tx.insert(categories).values(values).returning())[0];

export const updateCategory = async (id: string, values: Partial<typeof categories.$inferInsert>, tx: Tx = db) =>
  (await tx.update(categories).set(values).where(eq(categories.id, id)).returning())[0];

export const deleteCategory = (id: string, tx: Tx = db) => tx.delete(categories).where(eq(categories.id, id));

/* drag-to-reorder: ids in their new order */
export async function setCategoryPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) {
    await tx.update(categories).set({ position }).where(eq(categories.id, id));
  }
}

export const productCountByCategory = (tx: Tx = db) =>
  tx.select({ categoryId: products.categoryId, groupId: products.groupId, n: count() })
    .from(products)
    .groupBy(products.categoryId, products.groupId);

/* ---------- groups ("sections") ---------- */

export const listGroups = (categoryId: string, tx: Tx = db) =>
  tx.query.categoryGroups.findMany({ where: eq(categoryGroups.categoryId, categoryId), orderBy: asc(categoryGroups.position) });

export const insertGroups = (rows: (typeof categoryGroups.$inferInsert)[], tx: Tx = db) =>
  rows.length ? tx.insert(categoryGroups).values(rows).returning() : Promise.resolve([]);

export const updateGroup = (id: string, values: Partial<typeof categoryGroups.$inferInsert>, tx: Tx = db) =>
  tx.update(categoryGroups).set(values).where(eq(categoryGroups.id, id));

export const deleteGroups = (ids: string[], tx: Tx = db) =>
  ids.length ? tx.delete(categoryGroups).where(inArray(categoryGroups.id, ids)) : Promise.resolve();

/* ---------- products ---------- */

/* product page: everything getProduct() in utils/product.ts builds today */
export const findProductByPath = (categorySlug: string, slug: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: and(
      eq(products.slug, slug),
      eq(products.categoryId, sql`(select id from categories where slug = ${categorySlug})`),
    ),
    with: {
      category: true,
      group: true,
      images: { orderBy: asc(productImages.position) },
      variations: {
        orderBy: asc(productVariations.position),
        with: { set: { with: { choices: { orderBy: (c, { asc }) => asc(c.position) } } } },
      },
    },
  });

export const findProductById = (id: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: eq(products.id, id),
    with: { category: true, group: true, images: true, variations: { with: { set: { with: { choices: true } } } } },
  });

/* /admin/products/[id] uses the EMF code in the URL */
export const findProductByCode = (code: string, tx: Tx = db) =>
  tx.query.products.findFirst({
    where: eq(products.code, code),
    with: { category: true, group: true, images: { orderBy: asc(productImages.position) }, variations: { orderBy: asc(productVariations.position) } },
  });

export interface ProductFilter {
  categoryId?: string;
  status?: "published" | "draft";
  q?: string;
  limit?: number;
  offset?: number;
}

/* admin products list */
export const listProducts = ({ categoryId, status, q, limit = 50, offset = 0 }: ProductFilter = {}, tx: Tx = db) =>
  tx.query.products.findMany({
    where: and(
      categoryId ? eq(products.categoryId, categoryId) : undefined,
      status ? eq(products.status, status) : undefined,
      q ? ilike(products.name, `%${q}%`) : undefined,
    ),
    orderBy: (p, { desc }) => desc(p.updatedAt),
    limit,
    offset,
    with: { category: { columns: { slug: true, name: true } }, group: { columns: { name: true } }, variations: { columns: { setId: true } } },
  });

export const countProducts = async (where: { status?: "published" | "draft" } = {}, tx: Tx = db) =>
  (await tx.select({ n: count() }).from(products).where(where.status ? eq(products.status, where.status) : undefined))[0].n;

export const insertProduct = async (values: typeof products.$inferInsert, tx: Tx = db) =>
  (await tx.insert(products).values(values).returning())[0];

export const updateProduct = async (id: string, values: Partial<typeof products.$inferInsert>, tx: Tx = db) =>
  (await tx.update(products).set(values).where(eq(products.id, id)).returning())[0];

export const setProductsStatus = (ids: string[], status: "published" | "draft", tx: Tx = db) =>
  tx.update(products)
    .set({ status, publishedAt: status === "published" ? new Date() : null })
    .where(inArray(products.id, ids));

export const deleteProducts = (ids: string[], tx: Tx = db) => tx.delete(products).where(inArray(products.id, ids));

export const slugTaken = async (categoryId: string, slug: string, exceptId?: string, tx: Tx = db) => {
  const row = await tx.query.products.findFirst({
    where: and(eq(products.categoryId, categoryId), eq(products.slug, slug)),
    columns: { id: true },
  });
  return !!row && row.id !== exceptId;
};

/* replace the product's variation sets with this ordered list */
export async function setProductVariations(productId: string, setIds: string[], tx: Tx = db) {
  await tx.delete(productVariations).where(eq(productVariations.productId, productId));
  if (setIds.length) {
    await tx.insert(productVariations).values(setIds.map((setId, position) => ({ productId, setId, position })));
  }
}

/* replace the product's photos with this ordered list */
export async function setProductImages(productId: string, images: { url: string; alt?: string }[], tx: Tx = db) {
  await tx.delete(productImages).where(eq(productImages.productId, productId));
  if (images.length) {
    await tx.insert(productImages).values(images.map((img, position) => ({ productId, url: img.url, alt: img.alt ?? "", position })));
  }
}

/* other published products in the same group, for "related products" */
export const listRelatedProducts = (productId: string, groupId: string, limit = 8, tx: Tx = db) =>
  tx.query.products.findMany({
    where: and(eq(products.groupId, groupId), eq(products.status, "published"), sql`${products.id} <> ${productId}`),
    orderBy: asc(products.position),
    limit,
  });

/* every published category/item pair, for generateStaticParams and the sitemap */
export const listProductPaths = (tx: Tx = db) =>
  tx.select({ category: categories.slug, item: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.status, "published"), eq(categories.visible, true)));
```

### `queries/variations.ts`

```ts
import "server-only";
import { asc, countDistinct, eq, inArray, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { categories, productVariations, products, variationChoices, variationSets } from "@/db/schema";

export const listVariationSets = (tx: Tx = db) =>
  tx.query.variationSets.findMany({
    orderBy: asc(variationSets.name),
    with: { choices: { orderBy: asc(variationChoices.position) } },
  });

/* "Used by N products in Clothing, Mugs" on /admin/variations */
export const variationUsage = (tx: Tx = db) =>
  tx.select({
      setId: productVariations.setId,
      productCount: countDistinct(productVariations.productId),
      categories: sql<string[]>`array_agg(distinct ${categories.name})`,
    })
    .from(productVariations)
    .innerJoin(products, eq(products.id, productVariations.productId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .groupBy(productVariations.setId);

export const findVariationSet = (id: string, tx: Tx = db) =>
  tx.query.variationSets.findFirst({ where: eq(variationSets.id, id), with: { choices: { orderBy: asc(variationChoices.position) } } });

export const findVariationSetsByIds = (ids: string[], tx: Tx = db) =>
  tx.query.variationSets.findMany({ where: inArray(variationSets.id, ids), with: { choices: true } });

export const insertVariationSet = async (values: typeof variationSets.$inferInsert, tx: Tx = db) =>
  (await tx.insert(variationSets).values(values).returning())[0];

export const updateVariationSet = (id: string, values: Partial<typeof variationSets.$inferInsert>, tx: Tx = db) =>
  tx.update(variationSets).set(values).where(eq(variationSets.id, id));

/* replace every choice in a set; choices keep their id when the key is unchanged */
export async function replaceChoices(setId: string, choices: Omit<typeof variationChoices.$inferInsert, "setId">[], tx: Tx = db) {
  await tx.delete(variationChoices).where(eq(variationChoices.setId, setId));
  if (choices.length) {
    await tx.insert(variationChoices).values(choices.map((c, position) => ({ ...c, setId, position })));
  }
}

export const productsUsingSet = (setId: string, tx: Tx = db) =>
  tx.select({ id: products.id, code: products.code, name: products.name })
    .from(productVariations)
    .innerJoin(products, eq(products.id, productVariations.productId))
    .where(eq(productVariations.setId, setId));

export const deleteVariationSet = (id: string, tx: Tx = db) => tx.delete(variationSets).where(eq(variationSets.id, id));
```

### `queries/ready.ts`

```ts
import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { readyItemSizes, readyItems } from "@/db/schema";

export const listReadyItems = ({ activeOnly = false, featuredOnly = false } = {}, tx: Tx = db) =>
  tx.query.readyItems.findMany({
    where: and(activeOnly ? eq(readyItems.active, true) : undefined, featuredOnly ? eq(readyItems.featured, true) : undefined),
    orderBy: asc(readyItems.position),
    with: { sizes: { orderBy: asc(readyItemSizes.position) } },
  });

export const findReadyItemBySlug = (slug: string, tx: Tx = db) =>
  tx.query.readyItems.findFirst({ where: eq(readyItems.slug, slug), with: { sizes: { orderBy: asc(readyItemSizes.position) } } });

export const findReadyItemById = (id: string, tx: Tx = db) =>
  tx.query.readyItems.findFirst({ where: eq(readyItems.id, id), with: { sizes: { orderBy: asc(readyItemSizes.position) } } });

export const insertReadyItem = async (values: typeof readyItems.$inferInsert, tx: Tx = db) =>
  (await tx.insert(readyItems).values(values).returning())[0];

export const updateReadyItem = async (id: string, values: Partial<typeof readyItems.$inferInsert>, tx: Tx = db) =>
  (await tx.update(readyItems).set(values).where(eq(readyItems.id, id)).returning())[0];

export async function replaceReadySizes(itemId: string, sizes: Omit<typeof readyItemSizes.$inferInsert, "itemId">[], tx: Tx = db) {
  await tx.delete(readyItemSizes).where(eq(readyItemSizes.itemId, itemId));
  if (sizes.length) await tx.insert(readyItemSizes).values(sizes.map((s, position) => ({ ...s, itemId, position })));
}

export const deleteReadyItem = (id: string, tx: Tx = db) => tx.delete(readyItems).where(eq(readyItems.id, id));

export async function setReadyItemPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(readyItems).set({ position }).where(eq(readyItems.id, id));
}
```

### `queries/shopping.ts`

```ts
import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { cartItems, favourites, savedDesigns } from "@/db/schema";

/* ---------- cart ---------- */

export const listCartItems = (userId: string, tx: Tx = db) =>
  tx.query.cartItems.findMany({
    where: eq(cartItems.userId, userId),
    orderBy: cartItems.createdAt,
    with: {
      product: { with: { category: true, images: { limit: 1 }, variations: { with: { set: { with: { choices: true } } } } } },
      readyItem: { with: { sizes: true } },
      readySize: true,
    },
  });

/* same line again: add to its quantity and files */
export const upsertCartItem = (values: typeof cartItems.$inferInsert, tx: Tx = db) =>
  tx.insert(cartItems)
    .values(values)
    .onConflictDoUpdate({
      target: [cartItems.userId, cartItems.lineKey],
      set: {
        quantity: sql`${cartItems.quantity} + excluded.quantity`,
        fileIds: sql`${cartItems.fileIds} || excluded.file_ids`,
      },
    })
    .returning();

export const setCartItemQuantity = (userId: string, id: string, quantity: number, tx: Tx = db) =>
  tx.update(cartItems).set({ quantity }).where(and(eq(cartItems.id, id), eq(cartItems.userId, userId))).returning();

export const deleteCartItem = (userId: string, id: string, tx: Tx = db) =>
  tx.delete(cartItems).where(and(eq(cartItems.id, id), eq(cartItems.userId, userId)));

export const clearCart = (userId: string, tx: Tx = db) => tx.delete(cartItems).where(eq(cartItems.userId, userId));

/* ---------- favourites ---------- */

export const listFavourites = (userId: string, tx: Tx = db) =>
  tx.query.favourites.findMany({
    where: eq(favourites.userId, userId),
    orderBy: desc(favourites.createdAt),
    with: { product: { with: { category: { columns: { slug: true, name: true } } } } },
  });

export const addFavourite = (userId: string, productId: string, tx: Tx = db) =>
  tx.insert(favourites).values({ userId, productId }).onConflictDoNothing();

export const removeFavourite = (userId: string, productId: string, tx: Tx = db) =>
  tx.delete(favourites).where(and(eq(favourites.userId, userId), eq(favourites.productId, productId)));

/* ---------- saved designs ---------- */

export const listSavedDesigns = (userId: string, tx: Tx = db) =>
  tx.query.savedDesigns.findMany({
    where: eq(savedDesigns.userId, userId),
    orderBy: desc(savedDesigns.updatedAt),
    with: { product: { with: { category: { columns: { slug: true } } } }, upload: true },
  });

export const insertSavedDesign = async (values: typeof savedDesigns.$inferInsert, tx: Tx = db) =>
  (await tx.insert(savedDesigns).values(values).returning())[0];

export const updateSavedDesign = (id: string, values: Partial<typeof savedDesigns.$inferInsert>, tx: Tx = db) =>
  tx.update(savedDesigns).set(values).where(eq(savedDesigns.id, id)).returning();

export const deleteSavedDesign = (userId: string, id: string, tx: Tx = db) =>
  tx.delete(savedDesigns).where(and(eq(savedDesigns.id, id), eq(savedDesigns.userId, userId)));
```

### `queries/checkout.ts`

```ts
import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { deliveryOptions, promoCodes } from "@/db/schema";

export const listDeliveryOptions = ({ activeOnly = true } = {}, tx: Tx = db) =>
  tx.query.deliveryOptions.findMany({
    where: activeOnly ? eq(deliveryOptions.active, true) : undefined,
    orderBy: asc(deliveryOptions.position),
  });

export const findDeliveryOption = (id: "pickup" | "accra" | "outside", tx: Tx = db) =>
  tx.query.deliveryOptions.findFirst({ where: eq(deliveryOptions.id, id) });

export const updateDeliveryOption = (id: "pickup" | "accra" | "outside", values: Partial<typeof deliveryOptions.$inferInsert>, tx: Tx = db) =>
  tx.update(deliveryOptions).set(values).where(eq(deliveryOptions.id, id));

export const findPromoCode = (code: string, tx: Tx = db) =>
  tx.query.promoCodes.findFirst({ where: eq(promoCodes.code, code.trim().toUpperCase()) });

/* row-locked read inside the checkout transaction, so two orders can't both use the last use */
export const lockPromoCode = async (id: string, tx: Tx) =>
  (await tx.select().from(promoCodes).where(eq(promoCodes.id, id)).for("update"))[0];

export const incrementPromoUse = (id: string, tx: Tx) =>
  tx.update(promoCodes).set({ usedCount: sql`${promoCodes.usedCount} + 1` }).where(eq(promoCodes.id, id));

export const listPromoCodes = (tx: Tx = db) => tx.query.promoCodes.findMany({ orderBy: (p, { desc }) => desc(p.createdAt) });
export const insertPromoCode = async (v: typeof promoCodes.$inferInsert, tx: Tx = db) => (await tx.insert(promoCodes).values(v).returning())[0];
export const updatePromoCode = (id: string, v: Partial<typeof promoCodes.$inferInsert>, tx: Tx = db) =>
  tx.update(promoCodes).set(v).where(eq(promoCodes.id, id));
export const deletePromoCode = (id: string, tx: Tx = db) => tx.delete(promoCodes).where(eq(promoCodes.id, id));
```

### `queries/orders.ts`

```ts
import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lt, or, sum } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { orderEvents, orderItemFiles, orderItems, orders, payments } from "@/db/schema";

export const insertOrder = async (values: typeof orders.$inferInsert, tx: Tx = db) =>
  (await tx.insert(orders).values(values).returning())[0];

export const insertOrderItems = (rows: (typeof orderItems.$inferInsert)[], tx: Tx = db) =>
  tx.insert(orderItems).values(rows).returning({ id: orderItems.id, position: orderItems.position });

export const insertOrderItemFiles = (rows: (typeof orderItemFiles.$inferInsert)[], tx: Tx = db) =>
  rows.length ? tx.insert(orderItemFiles).values(rows) : Promise.resolve();

export const insertOrderEvent = (values: typeof orderEvents.$inferInsert, tx: Tx = db) =>
  tx.insert(orderEvents).values(values);

const fullOrder = {
  items: { orderBy: asc(orderItems.position), with: { files: { with: { upload: true } } } },
  events: { orderBy: asc(orderEvents.at) },
  payments: { orderBy: desc(payments.createdAt) },
} as const;

export const findOrderByNumber = (number: string, tx: Tx = db) =>
  tx.query.orders.findFirst({ where: eq(orders.number, number), with: fullOrder });

export const findOrderById = (id: string, tx: Tx = db) =>
  tx.query.orders.findFirst({ where: eq(orders.id, id), with: fullOrder });

/* row-locked, for status and payment changes */
export const lockOrder = async (id: string, tx: Tx) =>
  (await tx.select().from(orders).where(eq(orders.id, id)).for("update"))[0];

/* /account/orders */
export const listOrdersForUser = (userId: string, tx: Tx = db) =>
  tx.query.orders.findMany({
    where: eq(orders.userId, userId),
    orderBy: desc(orders.placedAt),
    with: { items: { orderBy: asc(orderItems.position) } },
  });

export interface AdminOrderFilter {
  status?: (typeof orders.$inferSelect)["status"][];
  paymentStatus?: (typeof orders.$inferSelect)["paymentStatus"];
  /* order number, customer name or phone */
  q?: string;
  from?: Date;
  to?: Date;
  limit?: number;
  offset?: number;
}

/* /admin/orders */
export const listOrders = ({ status, paymentStatus, q, from, to, limit = 50, offset = 0 }: AdminOrderFilter = {}, tx: Tx = db) =>
  tx.query.orders.findMany({
    where: and(
      status?.length ? inArray(orders.status, status) : undefined,
      paymentStatus ? eq(orders.paymentStatus, paymentStatus) : undefined,
      q ? or(ilike(orders.number, `%${q}%`), ilike(orders.customerName, `%${q}%`), ilike(orders.customerPhone, `%${q}%`)) : undefined,
      from ? gte(orders.placedAt, from) : undefined,
      to ? lt(orders.placedAt, to) : undefined,
    ),
    orderBy: desc(orders.placedAt),
    limit,
    offset,
    with: { items: { orderBy: asc(orderItems.position) } },
  });

export const updateOrder = async (id: string, values: Partial<typeof orders.$inferInsert>, tx: Tx = db) =>
  (await tx.update(orders).set(values).where(eq(orders.id, id)).returning())[0];

/* dashboard tiles */
export const orderCountsByStatus = (tx: Tx = db) =>
  tx.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status);

export const paidRevenueBetween = async (from: Date, to: Date, tx: Tx = db) =>
  Number((await tx.select({ total: sum(orders.total) }).from(orders)
    .where(and(eq(orders.paymentStatus, "paid"), gte(orders.placedAt, from), lt(orders.placedAt, to))))[0].total ?? 0);

export const latestOrders = (limit = 5, tx: Tx = db) =>
  tx.query.orders.findMany({ orderBy: desc(orders.placedAt), limit, with: { items: true } });
```

### `queries/payments.ts`

```ts
import "server-only";
import { eq } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { payments } from "@/db/schema";

export const insertPayment = async (values: typeof payments.$inferInsert, tx: Tx = db) =>
  (await tx.insert(payments).values(values).returning())[0];

export const findPaymentByReference = (reference: string, tx: Tx = db) =>
  tx.query.payments.findFirst({ where: eq(payments.reference, reference), with: { order: true } });

export const lockPaymentByReference = async (reference: string, tx: Tx) =>
  (await tx.select().from(payments).where(eq(payments.reference, reference)).for("update"))[0];

export const updatePayment = (id: string, values: Partial<typeof payments.$inferInsert>, tx: Tx = db) =>
  tx.update(payments).set(values).where(eq(payments.id, id));

export const listPaymentsForOrder = (orderId: string, tx: Tx = db) =>
  tx.query.payments.findMany({ where: eq(payments.orderId, orderId), orderBy: (p, { desc }) => desc(p.createdAt) });
```

### `queries/content.ts`

```ts
import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db, type Tx } from "@/db";
import {
  contactMessages, heroSlides, promoDeals, siteSettings, trainingApplications, trainingCourses,
  type SettingKey, type SiteSettings,
} from "@/db/schema";

/* ---------- settings ---------- */

export async function getSetting<K extends SettingKey>(key: K, tx: Tx = db): Promise<SiteSettings[K] | undefined> {
  const row = await tx.query.siteSettings.findFirst({ where: eq(siteSettings.key, key) });
  return row?.value as SiteSettings[K] | undefined;
}

export async function getSettings<K extends SettingKey>(keys: K[], tx: Tx = db) {
  const rows = await tx.query.siteSettings.findMany({ where: inArray(siteSettings.key, keys) });
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<Pick<SiteSettings, K>>;
}

export const putSetting = <K extends SettingKey>(key: K, value: SiteSettings[K], updatedBy?: string, tx: Tx = db) =>
  tx.insert(siteSettings)
    .values({ key, value, updatedBy })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedBy, updatedAt: new Date() } });

export const deleteSetting = (key: SettingKey, tx: Tx = db) => tx.delete(siteSettings).where(eq(siteSettings.key, key));

/* ---------- hero slides ---------- */

export const listHeroSlides = ({ visibleOnly = false } = {}, tx: Tx = db) =>
  tx.query.heroSlides.findMany({
    where: visibleOnly ? eq(heroSlides.hidden, false) : undefined,
    orderBy: asc(heroSlides.position),
  });
export const findHeroSlide = (id: string, tx: Tx = db) => tx.query.heroSlides.findFirst({ where: eq(heroSlides.id, id) });
export const insertHeroSlide = async (v: typeof heroSlides.$inferInsert, tx: Tx = db) => (await tx.insert(heroSlides).values(v).returning())[0];
export const updateHeroSlide = async (id: string, v: Partial<typeof heroSlides.$inferInsert>, tx: Tx = db) =>
  (await tx.update(heroSlides).set(v).where(eq(heroSlides.id, id)).returning())[0];
export const deleteHeroSlide = (id: string, tx: Tx = db) => tx.delete(heroSlides).where(eq(heroSlides.id, id));
export async function setHeroSlidePositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(heroSlides).set({ position }).where(eq(heroSlides.id, id));
}

/* ---------- promo deals ---------- */

export const listPromoDeals = ({ activeOnly = false } = {}, tx: Tx = db) =>
  tx.query.promoDeals.findMany({ where: activeOnly ? eq(promoDeals.active, true) : undefined, orderBy: asc(promoDeals.position) });
export const findPromoDeal = (id: string, tx: Tx = db) => tx.query.promoDeals.findFirst({ where: eq(promoDeals.id, id) });
export const insertPromoDeal = async (v: typeof promoDeals.$inferInsert, tx: Tx = db) => (await tx.insert(promoDeals).values(v).returning())[0];
export const updatePromoDeal = async (id: string, v: Partial<typeof promoDeals.$inferInsert>, tx: Tx = db) =>
  (await tx.update(promoDeals).set(v).where(eq(promoDeals.id, id)).returning())[0];
export const deletePromoDeal = (id: string, tx: Tx = db) => tx.delete(promoDeals).where(eq(promoDeals.id, id));
export async function setPromoDealPositions(ids: string[], tx: Tx = db) {
  for (const [position, id] of ids.entries()) await tx.update(promoDeals).set({ position }).where(eq(promoDeals.id, id));
}

/* ---------- training ---------- */

export const listTrainingCourses = ({ openOnly = false } = {}, tx: Tx = db) =>
  tx.query.trainingCourses.findMany({ where: openOnly ? eq(trainingCourses.open, true) : undefined, orderBy: asc(trainingCourses.position) });
export const findTrainingCourse = (id: string, tx: Tx = db) => tx.query.trainingCourses.findFirst({ where: eq(trainingCourses.id, id) });
export const insertTrainingCourse = async (v: typeof trainingCourses.$inferInsert, tx: Tx = db) =>
  (await tx.insert(trainingCourses).values(v).returning())[0];
export const updateTrainingCourse = async (id: string, v: Partial<typeof trainingCourses.$inferInsert>, tx: Tx = db) =>
  (await tx.update(trainingCourses).set(v).where(eq(trainingCourses.id, id)).returning())[0];
export const deleteTrainingCourse = (id: string, tx: Tx = db) => tx.delete(trainingCourses).where(eq(trainingCourses.id, id));

export const insertTrainingApplication = async (v: typeof trainingApplications.$inferInsert, tx: Tx = db) =>
  (await tx.insert(trainingApplications).values(v).returning())[0];
export const listTrainingApplications = ({ courseId }: { courseId?: string } = {}, tx: Tx = db) =>
  tx.query.trainingApplications.findMany({
    where: courseId ? eq(trainingApplications.courseId, courseId) : undefined,
    orderBy: desc(trainingApplications.createdAt),
  });
export const updateTrainingApplication = (id: string, v: Partial<typeof trainingApplications.$inferInsert>, tx: Tx = db) =>
  tx.update(trainingApplications).set(v).where(eq(trainingApplications.id, id));

/* ---------- contact messages ---------- */

export const insertContactMessage = async (v: typeof contactMessages.$inferInsert, tx: Tx = db) =>
  (await tx.insert(contactMessages).values(v).returning())[0];
export const listContactMessages = (tx: Tx = db) => tx.query.contactMessages.findMany({ orderBy: desc(contactMessages.createdAt) });
export const updateContactMessage = (id: string, v: Partial<typeof contactMessages.$inferInsert>, tx: Tx = db) =>
  tx.update(contactMessages).set(v).where(eq(contactMessages.id, id));
```

### `queries/uploads.ts`

```ts
import "server-only";
import { and, eq, inArray, lt } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { uploads } from "@/db/schema";

export const insertUpload = async (v: typeof uploads.$inferInsert, tx: Tx = db) => (await tx.insert(uploads).values(v).returning())[0];
export const confirmUpload = (id: string, tx: Tx = db) => tx.update(uploads).set({ confirmed: true }).where(eq(uploads.id, id)).returning();
export const findUploads = (ids: string[], tx: Tx = db) =>
  ids.length ? tx.query.uploads.findMany({ where: inArray(uploads.id, ids) }) : Promise.resolve([]);
/* started but never finished, for the cleanup job */
export const listStaleUploads = (before: Date, tx: Tx = db) =>
  tx.query.uploads.findMany({ where: and(eq(uploads.confirmed, false), lt(uploads.createdAt, before)) });
export const deleteUploads = (ids: string[], tx: Tx = db) => tx.delete(uploads).where(inArray(uploads.id, ids));
```

### `queries/search.ts`

Replaces the in-memory index in `utils/search.ts`. The synonyms list (`SEARCH_SYNONYMS`) stays in code: the service expands the query into several terms before calling this.

```ts
import "server-only";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { categories, categoryGroups, products } from "@/db/schema";

/* published products whose name, group or category matches any of the terms */
export function searchProducts(terms: string[], { categorySlug, limit = 60 }: { categorySlug?: string; limit?: number } = {}, tx: Tx = db) {
  const like = (t: string) => or(ilike(products.name, `%${t}%`), ilike(categoryGroups.name, `%${t}%`), ilike(categories.name, `%${t}%`));
  const score = sql<number>`greatest(${sql.join(terms.map((t) => sql`similarity(${products.name}, ${t})`), sql`, `)})`;
  return tx.select({
      id: products.id, code: products.code, slug: products.slug, name: products.name, art: products.art, color: products.color,
      unitPrice: products.unitPrice, unitLabel: products.unitLabel,
      categorySlug: categories.slug, categoryName: categories.name, groupName: categoryGroups.name, score,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(categoryGroups, eq(categoryGroups.id, products.groupId))
    .where(and(
      eq(products.status, "published"),
      eq(categories.visible, true),
      categorySlug ? eq(categories.slug, categorySlug) : undefined,
      or(...terms.map(like)),
    ))
    .orderBy(desc(score))
    .limit(limit);
}

/* "Did you mean": nearest product names when nothing matches */
export const nearestProductNames = (q: string, limit = 3, tx: Tx = db) =>
  tx.select({ name: products.name })
    .from(products)
    .where(and(eq(products.status, "published"), sql`similarity(${products.name}, ${q}) > 0.2`))
    .orderBy(desc(sql`similarity(${products.name}, ${q})`))
    .limit(limit);
```

---

## 7. Seeding (`src/db/seed.ts`)

Run once per environment (`yarn db:seed`). It turns the sample data the UI is built on into rows, so the site looks the same the day the database is switched on.

| Source in `utils/sampleData.ts` | Target |
| --- | --- |
| `CATEGORIES` (+ `CATEGORY_PHOTOS`, `CATEGORY_ICONS`) | `categories`, `category_groups` |
| `PRODUCT_TEMPLATES` + `PRODUCT_OVERRIDES`, built with `getProduct()` | `products` (keep the `EMF-1001…` codes), `product_variations` |
| Every `OptionGroup`, deduplicated the way `utils/admin.ts buildVariations()` does | `variation_sets`, `variation_choices` |
| `ADMIN_DRAFT_IDS` | `products.status = 'draft'` |
| `READY_ITEMS` | `ready_items`, `ready_item_sizes` |
| `DELIVERY_OPTIONS` | `delivery_options` |
| `RUSH_ORDER`, `CONTACT`, `SOCIAL_LINKS`, `PROMO_PAGE`, `PHOTO_DEFAULTS` | `site_settings` |
| `HERO_SLIDES` | `hero_slides` |
| `PROMO_DEALS` | `promo_deals` |
| `TRAINING_SESSIONS` | `training_courses` |
| First owner account (from env `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD`) | `users` with `role = 'owner'` |

Sample orders (`ADMIN_ORDERS`) are only seeded when `SEED_SAMPLE_ORDERS=1`, never in production. `SAMPLE_ACCOUNT` (the customer account pages' sample) is not seeded.

How it is built:

- `src/db/seed-data.ts` holds the pure mapping (sampleData → row objects) and imports no database code, so it can be checked without a connection.
- `src/db/seed.ts` imports `./load-env` first (ES imports are hoisted, and `src/db/index.ts` reads `DATABASE_URL` as soon as it loads), then inserts everything in one transaction.
- It refuses to run if `categories` already has rows. `yarn db:seed --reset` truncates every table except `users` and `sessions` first.
- The owner account is upserted on email, so re-running updates its name and password instead of failing.
- After the transaction: `setval('product_code_seq', 7000)` (new products start at EMF-7001), and the order sequence is only moved if sample orders go past its 24200 start.
- It ends with a table of row counts.

Expected rows from the current sample data: 7 categories, 15 groups, 30 variation sets (140 choices), 65 products (3 drafts) with 225 variation links, 5 ready items (8 sizes), 3 delivery options, 5 settings, 4 hero slides, 6 promo deals, 3 training courses. With sample orders: 8 orders, 10 lines, 5 payments.

Sample data quirks: `ADMIN_DRAFT_IDS` lists EMF-3203 and EMF-5203, which no product has, so only 3 products are drafts. One sample order line refers to EMF-2004, which doesn't exist, so it is saved with no `product_id` and `href = "/shop"`.

---

## 8. What stays in code (not in the database)

Product drawings (`ArtKind`, `components/products/ProductArt.tsx`, shown only for products without an uploaded photo), the shirt showcase slide content (`HERO`), business-card finishes (`FINISHES`), the home page category tiles and promo tiles, page header photos (a category's own banner replaces its standard one), search synonyms and popular searches. None of these are edited in the admin today. If staff later need to edit one, it gets a `site_settings` key, following the pattern above.
