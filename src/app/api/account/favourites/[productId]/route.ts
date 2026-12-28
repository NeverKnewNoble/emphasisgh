import { handle, noContent } from "@/app/api/_lib/http";
import { findProductRef } from "@/app/api/_lib/catalog";
import { removeFavourite } from "@/db/queries/shopping";

type Ctx = RouteContext<"/api/account/favourites/[productId]">;

/* DELETE /api/account/favourites/[productId]: 204, also when it wasn't a favourite.
   productId is the id, the EMF code, or "category/item" sent URL-encoded (category%2Fitem). */
export const DELETE = handle<Ctx, "user">("user", async (_req, ctx, viewer) => {
  const { productId } = await ctx.params;
  let ref = productId;
  try {
    ref = decodeURIComponent(productId);
  } catch {}
  const product = await findProductRef(ref);
  if (product) await removeFavourite(viewer.id, product.id);
  return noContent();
});
