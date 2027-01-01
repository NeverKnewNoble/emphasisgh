import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import { cartItems, favourites, productImages, savedDesigns } from "@/db/schema";

/* ---------- cart ---------- */

export const listCartItems = (userId: string, tx: Tx = db) =>
  tx.query.cartItems.findMany({
    where: eq(cartItems.userId, userId),
    orderBy: asc(cartItems.createdAt),
    with: {
      product: {
        with: {
          category: true,
          images: { orderBy: asc(productImages.position), limit: 1 },
          variations: { with: { set: { with: { choices: true } } } },
        },
      },
      readyItem: { with: { sizes: true } },
      readySize: true,
    },
  });

/* same line again: add to its quantity and files */
export const upsertCartItem = (values: typeof cartItems.$inferInsert, tx: Tx = db) =>
  tx
    .insert(cartItems)
    .values(values)
    .onConflictDoUpdate({
      target: [cartItems.userId, cartItems.lineKey],
      set: {
        quantity: sql`${cartItems.quantity} + excluded."quantity"`,
        fileIds: sql`${cartItems.fileIds} || excluded."file_ids"`,
        updatedAt: new Date(),
      },
    })
    .returning();

export const setCartItemQuantity = (userId: string, id: string, quantity: number, tx: Tx = db) =>
  tx
    .update(cartItems)
    .set({ quantity })
    .where(and(eq(cartItems.id, id), eq(cartItems.userId, userId)))
    .returning();

export const deleteCartItem = (userId: string, id: string, tx: Tx = db) =>
  tx.delete(cartItems).where(and(eq(cartItems.id, id), eq(cartItems.userId, userId)));

export const clearCart = (userId: string, tx: Tx = db) => tx.delete(cartItems).where(eq(cartItems.userId, userId));

/* ---------- favourites ---------- */

export const listFavourites = (userId: string, tx: Tx = db) =>
  tx.query.favourites.findMany({
    where: eq(favourites.userId, userId),
    orderBy: desc(favourites.createdAt),
    with: {
      product: {
        with: {
          category: { columns: { slug: true, name: true } },
          images: { columns: { url: true }, orderBy: asc(productImages.position), limit: 1 },
        },
      },
    },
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
