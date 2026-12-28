/* Fills a new database with the sample data the UI is built on, so the site looks the same
   the day the database is switched on.

   yarn db:seed                  seed an empty database
   yarn db:seed --reset          empty every table except users, sessions and accounts first, then seed
   yarn db:seed --products       add only the sample products to the categories and variations already
                                 in the database (refuses if there are products already)
   SEED_SAMPLE_CONTENT=1         also add the sample products, products for sale, promotions,
                                 home page slides and training courses (left out by default)
   SEED_SAMPLE_ORDERS=1          also add the sample admin orders; needs SEED_SAMPLE_CONTENT=1 (never in production)
   SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD, SEED_OWNER_NAME   create or update the owner account */
import "./load-env"; // must stay first: ./index reads DATABASE_URL as soon as it is imported
import { hash } from "@node-rs/argon2";
import { asc, count, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { closeDb, db } from "./index";
import * as s from "./schema";
import {
  categorySeeds, deliveryOptionRows, heroSlideRows, orderNumberValue, orderSeeds, productSeeds, promoDealRows,
  readyItemSeeds, sampleProducts, siteSettingValues, trainingCourseRows, variationSetSeeds,
} from "./seed-data";
import type { Ids, SettingKey, Tx } from "@/types/db";

const RESET = process.argv.includes("--reset");
const PRODUCTS_ONLY = process.argv.includes("--products");
/* By default only the structure is seeded: categories, variations, delivery options and contact settings.
   The shop's own products, ready-made items, deals, slides and courses are added in the admin. */
const WITH_CONTENT = process.env.SEED_SAMPLE_CONTENT === "1";
const WITH_ORDERS = WITH_CONTENT && process.env.SEED_SAMPLE_ORDERS === "1";

/* Every table the seed owns. users, sessions, accounts and verifications are left alone so sign-ins survive a reset. */
const RESET_TABLES = [
  "categories", "category_groups", "products", "product_images", "variation_sets", "variation_choices",
  "product_variations", "ready_items", "ready_item_sizes", "delivery_options", "promo_codes", "hero_slides",
  "promo_deals", "training_courses", "training_applications", "contact_messages", "site_settings", "orders",
  "order_items", "order_item_files", "order_events", "payments", "cart_items", "favourites", "saved_designs",
  "uploads",
];

/* 1. Categories, then their groups, keeping the menu order */
async function seedCategories(tx: Tx): Promise<Ids> {
  const ids: Ids = { categoryBySlug: new Map(), groupByPath: new Map() };
  for (const { row, groups } of categorySeeds()) {
    const [cat] = await tx.insert(s.categories).values(row).returning({ id: s.categories.id });
    ids.categoryBySlug.set(row.slug, cat.id);
    if (!groups.length) continue;
    const inserted = await tx
      .insert(s.categoryGroups)
      .values(groups.map((g) => ({ ...g, categoryId: cat.id })))
      .returning({ id: s.categoryGroups.id, slug: s.categoryGroups.slug });
    for (const g of inserted) ids.groupByPath.set(`${row.slug}/${g.slug}`, g.id);
  }
  return ids;
}

/* 2. Shared variation sets and their choices; returns set id by option signature */
async function seedVariationSets(tx: Tx, products = sampleProducts()) {
  const setBySignature = new Map<string, string>();
  for (const { signature, row, choices } of variationSetSeeds(products)) {
    const [set] = await tx.insert(s.variationSets).values(row).returning({ id: s.variationSets.id });
    setBySignature.set(signature, set.id);
    if (choices.length) await tx.insert(s.variationChoices).values(choices.map((c) => ({ ...c, setId: set.id })));
  }
  return setBySignature;
}

/* 3. Products with their EMF codes, then the links to their variation sets in option order */
async function seedProducts(tx: Tx, ids: Ids, setBySignature: Map<string, string>) {
  const products = sampleProducts();
  const seeds = productSeeds(products);
  const inserted = await tx
    .insert(s.products)
    .values(
      seeds.map(({ categorySlug, groupSlug, row }) => ({
        ...row,
        categoryId: ids.categoryBySlug.get(categorySlug)!,
        groupId: ids.groupByPath.get(`${categorySlug}/${groupSlug}`) ?? null,
      })),
    )
    .returning({ id: s.products.id, code: s.products.code });
  const productByCode = new Map(inserted.map((p) => [p.code, p.id]));

  const links = seeds.flatMap(({ row, signatures }) =>
    signatures.map((sig, position) => ({ productId: productByCode.get(row.code!)!, setId: setBySignature.get(sig)!, position })),
  );
  if (links.length) await tx.insert(s.productVariations).values(links);

  // web address pieces by code, for the sample order lines
  const linkByCode = new Map(seeds.map(({ categorySlug, row }) => [row.code!, { categorySlug, slug: row.slug }]));
  return { productByCode, linkByCode };
}

/*
  --products: rebuilds the lookups seedProducts needs from what is already in the database.
  Categories and groups are matched by slug, variation sets by the same signature the seed groups
  them by (name, display, required, choice labels). A set that isn't there any more (edited or
  deleted in the admin) is created again from the sample data.
*/
async function existingIds(tx: Tx, products = sampleProducts()) {
  const ids: Ids = { categoryBySlug: new Map(), groupByPath: new Map() };
  const cats = await tx.query.categories.findMany({ with: { groups: true } });
  for (const cat of cats) {
    ids.categoryBySlug.set(cat.slug, cat.id);
    for (const g of cat.groups) ids.groupByPath.set(`${cat.slug}/${g.slug}`, g.id);
  }
  const missingCategories = [...new Set(productSeeds(products).map((p) => p.categorySlug))].filter((c) => !ids.categoryBySlug.has(c));
  if (missingCategories.length) throw new Error(`These categories are missing, so their products can't be added: ${missingCategories.join(", ")}`);

  const setBySignature = new Map<string, string>();
  const sets = await tx.query.variationSets.findMany({
    with: { choices: { orderBy: (c) => [asc(c.position)] } },
  });
  for (const set of sets) {
    const signature = `${set.name}|${set.display}|${set.required ? "required" : ""}|${set.choices.map((c) => c.label).join(",")}`;
    if (!setBySignature.has(signature)) setBySignature.set(signature, set.id);
  }
  let created = 0;
  for (const { signature, row, choices } of variationSetSeeds(products)) {
    if (setBySignature.has(signature)) continue;
    const [set] = await tx.insert(s.variationSets).values(row).returning({ id: s.variationSets.id });
    setBySignature.set(signature, set.id);
    if (choices.length) await tx.insert(s.variationChoices).values(choices.map((c) => ({ ...c, setId: set.id })));
    created++;
  }
  if (created) console.log(`Re-created ${created} variation sets that were no longer in the database.`);
  return { ids, setBySignature };
}

/* New products get the next EMF code after the highest one in use (the samples go up to EMF-7103), never below EMF-7001 */
async function continueProductCodes() {
  await db.execute(sql`
    select setval('product_code_seq', greatest(7000, coalesce(
      (select max(substring(code from 5)::bigint) from products where code ~ '^EMF-[0-9]+$'), 0)))`);
}

async function seedProductsOnly() {
  const [{ n: existing }] = await db.select({ n: count() }).from(s.products);
  if (existing > 0) {
    console.error(`The database already has ${existing} products. Delete them first, or use "yarn db:seed --reset".`);
    process.exitCode = 1;
    return;
  }
  await db.transaction(async (tx) => {
    const { ids, setBySignature } = await existingIds(tx);
    await seedProducts(tx, ids, setBySignature);
  });
  await continueProductCodes();
  const [{ n: products }] = await db.select({ n: count() }).from(s.products);
  const [{ n: links }] = await db.select({ n: count() }).from(s.productVariations);
  console.log(`Added the sample products: ${products} products, ${links} variation links.`);
}

/* 4. Ready-made items and their sizes */
async function seedReadyItems(tx: Tx) {
  for (const { row, sizes } of readyItemSeeds()) {
    const [item] = await tx.insert(s.readyItems).values(row).returning({ id: s.readyItems.id });
    if (sizes.length) await tx.insert(s.readyItemSizes).values(sizes.map((z) => ({ ...z, itemId: item.id })));
  }
}

/* 5–8. Delivery options, site settings, hero slides, deals and training courses */
async function seedContent(tx: Tx) {
  await tx.insert(s.deliveryOptions).values(deliveryOptionRows());

  const settings = siteSettingValues();
  const keys = Object.keys(settings) as SettingKey[];
  await tx.insert(s.siteSettings).values(keys.map((key) => ({ key, value: settings[key] })));

  if (!WITH_CONTENT) return;
  await tx.insert(s.heroSlides).values(heroSlideRows());
  await tx.insert(s.promoDeals).values(promoDealRows());
  await tx.insert(s.trainingCourses).values(trainingCourseRows());
}

/* 9. The first owner account, from the environment. Re-running updates it instead of failing. */
async function seedOwner(tx: Tx) {
  const email = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_OWNER_PASSWORD;
  if (!email || !password) {
    console.warn("⚠ SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD not set: no owner account was created.");
    return;
  }
  const name = process.env.SEED_OWNER_NAME?.trim() || "Owner";
  /* Argon2id, the same hash Better Auth is set up with (src/app/api/_lib/betterAuth.ts) */
  const passwordHash = await hash(password);
  const [owner] = await tx
    .insert(s.users)
    .values({ name, email, role: "owner", emailVerified: true })
    .onConflictDoUpdate({ target: s.users.email, set: { name, role: "owner" } })
    .returning({ id: s.users.id });
  /* Better Auth's credential account: accountId is the user id */
  await tx
    .insert(s.accounts)
    .values({ id: crypto.randomUUID(), accountId: owner.id, providerId: "credential", userId: owner.id, password: passwordHash })
    .onConflictDoUpdate({ target: [s.accounts.providerId, s.accounts.accountId], set: { password: passwordHash } });
  console.log(`Owner account ready: ${email}`);
}

/* 10. Sample orders with their lines, history and payments; returns the highest order number used */
async function seedSampleOrders(tx: Tx, productByCode: Map<string, string>, linkByCode: Map<string, { categorySlug: string; slug: string }>) {
  let maxNumber = 0;
  for (const { row, items, events, payment } of orderSeeds(linkByCode)) {
    const [order] = await tx.insert(s.orders).values(row).returning({ id: s.orders.id });
    maxNumber = Math.max(maxNumber, orderNumberValue(row.number!));
    if (items.length)
      await tx.insert(s.orderItems).values(
        items.map((it) => ({ ...it, orderId: order.id, productId: (it.productCode && productByCode.get(it.productCode)) || null })),
      );
    if (events.length) await tx.insert(s.orderEvents).values(events.map((e) => ({ ...e, orderId: order.id })));
    if (payment) await tx.insert(s.payments).values({ ...payment, orderId: order.id });
  }
  return maxNumber;
}

/* Row counts for the summary at the end */
async function summary() {
  const tables: [string, PgTable][] = [
    ["categories", s.categories], ["category_groups", s.categoryGroups], ["variation_sets", s.variationSets],
    ["variation_choices", s.variationChoices], ["products", s.products], ["product_variations", s.productVariations],
    ["ready_items", s.readyItems], ["ready_item_sizes", s.readyItemSizes], ["delivery_options", s.deliveryOptions],
    ["site_settings", s.siteSettings], ["hero_slides", s.heroSlides], ["promo_deals", s.promoDeals],
    ["training_courses", s.trainingCourses], ["users", s.users], ["orders", s.orders], ["order_items", s.orderItems],
    ["order_events", s.orderEvents], ["payments", s.payments],
  ];
  const rows: Record<string, number> = {};
  for (const [name, table] of tables) {
    const [{ n }] = await db.select({ n: count() }).from(table);
    rows[name] = n;
  }
  console.table(rows);
}

async function main() {
  if (PRODUCTS_ONLY) return seedProductsOnly();

  // Don't seed twice by accident: an existing catalogue needs --reset
  const [{ n: existing }] = await db.select({ n: count() }).from(s.categories);
  if (existing > 0 && !RESET) {
    console.error(`The database already has ${existing} categories. Run "yarn db:seed --reset" to empty it and seed again.`);
    process.exitCode = 1;
    return;
  }

  let maxOrderNumber = 0;
  await db.transaction(async (tx) => {
    if (RESET) {
      console.log("Emptying every table except the sign-in tables…");
      await tx.execute(sql.raw(`TRUNCATE TABLE ${RESET_TABLES.map((t) => `"${t}"`).join(", ")} RESTART IDENTITY CASCADE`));
    }
    const ids = await seedCategories(tx);
    const setBySignature = await seedVariationSets(tx);
    const { productByCode, linkByCode } = WITH_CONTENT
      ? await seedProducts(tx, ids, setBySignature)
      : { productByCode: new Map<string, string>(), linkByCode: new Map<string, { categorySlug: string; slug: string }>() };
    if (WITH_CONTENT) await seedReadyItems(tx);
    await seedContent(tx);
    await seedOwner(tx);
    if (WITH_ORDERS) maxOrderNumber = await seedSampleOrders(tx, productByCode, linkByCode);
  });

  await continueProductCodes();
  // New orders continue after the sample ones, or from the sequence's own start (24200) if that is higher.
  // setval(n) makes the next number n + 1.
  if (maxOrderNumber >= 24200) {
    await db.execute(sql.raw(`select setval('order_number_seq', ${Math.trunc(maxOrderNumber)})`));
  }

  if (process.env.SEED_SAMPLE_ORDERS === "1" && !WITH_CONTENT)
    console.warn("⚠ SEED_SAMPLE_ORDERS needs SEED_SAMPLE_CONTENT=1 (the orders point at sample products): no orders added.");
  console.log(
    WITH_CONTENT
      ? WITH_ORDERS ? "Seeded with sample content and orders." : "Seeded with sample content."
      : "Seeded categories, variations and settings (SEED_SAMPLE_CONTENT=1 adds the sample products and pages).",
  );
  await summary();
}

main()
  .catch((err: unknown) => {
    console.error("Seeding failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
