import { z } from "zod";
import { body, handle } from "@/app/api/_lib/http";
import { listFavouriteItems } from "@/app/api/_lib/catalog";
import { db } from "@/db";
import { findPublishedIdsByPaths } from "@/db/queries/catalog-routes";
import { addFavourite } from "@/db/queries/shopping";

const mergeInput = z.object({
  /* "category/item" ids from localStorage */
  ids: z.array(z.string().trim().max(200)).max(500),
});

/* POST /api/account/favourites/merge { ids }: FavouriteItem[] after adding the device's favourites */
export const POST = handle("user", async (req, _ctx, viewer) => {
  const { ids } = await body(req, mergeInput);
  const paths = [...new Set(ids)]
    .map((id) => id.split("/"))
    .filter((p) => p.length === 2 && p[0] && p[1])
    .map(([category, item]) => ({ category, item }));
  const productIds = await findPublishedIdsByPaths(paths);
  if (productIds.length) {
    await db.transaction(async (tx) => {
      for (const productId of productIds) await addFavourite(viewer.id, productId, tx);
    });
  }
  return listFavouriteItems(viewer.id);
});
