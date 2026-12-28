import { z } from "zod";
import { notFound, unprocessable } from "@/app/api/_lib/errors";
import { body, handle } from "@/app/api/_lib/http";
import { findProductRef, listFavouriteItems } from "@/app/api/_lib/catalog";
import { toFavourite } from "@/utils/api/catalog";
import { addFavourite } from "@/db/queries/shopping";

/* GET /api/account/favourites: FavouriteItem[] (unpublished products left out) */
export const GET = handle("user", async (_req, _ctx, viewer) => listFavouriteItems(viewer.id));

const addInput = z.object({
  /* the product id, its EMF code, or "category/item" (FavouriteItem.id) */
  productId: z.string().trim().min(1).max(200),
});

/* POST /api/account/favourites { productId }: FavouriteItem; adding twice is fine */
export const POST = handle("user", async (req, _ctx, viewer) => {
  const { productId } = await body(req, addInput);
  const product = await findProductRef(productId);
  if (!product) throw notFound("That product");
  if (product.status !== "published" || !product.category.visible) throw unprocessable("That product isn't available.");
  await addFavourite(viewer.id, product.id);
  return toFavourite(product);
});
