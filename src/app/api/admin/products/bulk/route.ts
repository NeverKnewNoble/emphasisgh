import { z } from "zod";
import { db } from "@/db";
import { deleteProductsByCodes, listProductImageUrlsByCodes, setStatusByCodes } from "@/db/queries/admin-catalog-routes";
import { releasePictures } from "@/app/api/_lib/pictures";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { body, handle } from "@/app/api/_lib/http";

const bulkInput = z.object({
  action: z.enum(["publish", "unpublish", "delete"]),
  codes: z.array(z.string().trim().min(1).max(40)).min(1, "Choose at least one product").max(500),
});

/* POST /api/admin/products/bulk  { action, codes } → { changed } */
export const POST = handle("staff", async (req) => {
  const { action, codes } = await body(req, bulkInput);
  const unique = [...new Set(codes)];
  let photos: string[] = [];
  const changed = await db.transaction(async (tx) => {
    if (action !== "delete") return setStatusByCodes(unique, action === "publish" ? "published" : "draft", tx);
    photos = await listProductImageUrlsByCodes(unique, tx); // before the delete: the rows cascade away
    return deleteProductsByCodes(unique, tx);
  });
  if (changed) invalidate(TAGS.catalog);
  await releasePictures(photos);
  return { changed };
});
