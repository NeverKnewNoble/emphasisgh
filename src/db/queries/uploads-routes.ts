import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import type { Tx } from "@/types/db";
import {
  categories, heroSlides, orderItems, productImages, products, promoDeals, readyItems, readySections, siteSettings, uploads, users,
} from "@/db/schema";

/* Extra upload queries for the /api/uploads routes */

export const findUploadById = (id: string, tx: Tx = db) => tx.query.uploads.findFirst({ where: eq(uploads.id, id) });

/* Marks the upload finished and stores where it ended up (the blob URL is only known after upload) */
export const confirmUploadWithBlob = async (
  id: string,
  blob: { url: string; sizeBytes?: number; mimeType?: string },
  tx: Tx = db,
) =>
  (
    await tx
      .update(uploads)
      .set({
        confirmed: true,
        url: blob.url,
        ...(blob.sizeBytes !== undefined && { sizeBytes: blob.sizeBytes }),
        ...(blob.mimeType && { mimeType: blob.mimeType }),
      })
      .where(eq(uploads.id, id))
      .returning()
  )[0];

/* The upload row for a stored file, found by its public address */
export const findUploadByUrl = (url: string, tx: Tx = db) => tx.query.uploads.findFirst({ where: eq(uploads.url, url) });

export const deleteUpload = async (id: string, tx: Tx = db) => {
  await tx.delete(uploads).where(eq(uploads.id, id));
};

/*
  True while anything still shows this picture: a banner, deal, category (its picture or page banner), ready-made item
  (its photos or a colour's photo), Shop page section, product photo or video, the sale or Shop page banner, the home page Promotions block, someone's profile photo, or a past order's line (orders keep their pictures forever).
*/
export const isPictureInUse = async (url: string, tx: Tx = db) => {
  const rows = await tx.execute<{ used: boolean }>(sql`
    select (
      exists (select 1 from ${heroSlides} where ${heroSlides.image} = ${url} or ${heroSlides.mobileImage} = ${url})
      or exists (select 1 from ${promoDeals} where ${promoDeals.image} = ${url})
      or exists (select 1 from ${categories} where ${categories.image} = ${url} or ${categories.bannerImage} = ${url})
      or exists (select 1 from ${readyItems} where ${readyItems.images} @> ${JSON.stringify([url])}::jsonb)
      or exists (select 1 from ${readyItems} where ${readyItems.colors} @> ${JSON.stringify([{ image: url }])}::jsonb)
      or exists (select 1 from ${readySections} where ${readySections.picture} = ${url})
      or exists (select 1 from ${productImages} where ${productImages.url} = ${url})
      or exists (select 1 from ${products} where ${products.videoUrl} = ${url})
      or exists (select 1 from ${orderItems} where ${orderItems.image} = ${url})
      or exists (select 1 from ${users} where ${users.image} = ${url})
      or exists (select 1 from ${siteSettings} where ${siteSettings.key} in ('promo_page', 'shop_page') and (${siteSettings.value}->>'image' = ${url} or ${siteSettings.value}->>'blockImage' = ${url}))
    ) as used
  `);
  return Boolean(rows[0]?.used);
};
