import { BlobNotFoundError, del, head } from "@vercel/blob";
import { handle } from "../../../_lib/http";
import { ApiError, notFound } from "../../../_lib/errors";
import { assertOwnsUpload, checkFile, storeFor, uuidSchema } from "../../../_lib/uploads";
import { viewUrl } from "@/utils/api/uploads";
import { confirmUploadWithBlob, findUploadById } from "@/db/queries/uploads-routes";

/*
  POST /api/uploads/[id]/complete — the browser calls this after upload() resolves.
  Checks the blob really exists (it works locally, where Vercel's callback can't
  reach), then marks the row confirmed with the final URL. Safe to call twice.
*/
export const POST = handle<RouteContext<"/api/uploads/[id]/complete">, "public">("public", async (_req, ctx, viewer) => {
  const id = uuidSchema.safeParse((await ctx.params).id);
  if (!id.success) throw notFound("That upload");
  const row = await findUploadById(id.data);
  if (!row) throw notFound("That upload");
  assertOwnsUpload(row, viewer);
  if (row.confirmed && row.url) return { id: row.id, url: viewUrl(row) };

  const { token } = storeFor(row.kind);
  const blob = await head(row.storageKey, { token }).catch((err: unknown) => {
    if (err instanceof BlobNotFoundError)
      throw new ApiError("UNPROCESSABLE", "The file didn't finish uploading. Please try again.");
    throw err;
  });

  /* the client token already capped type and size; this guards against a token from another row */
  try {
    checkFile({ kind: row.kind, filename: row.filename, mimeType: row.mimeType, size: blob.size });
  } catch (err) {
    await del(blob.url, { token }).catch(() => {});
    throw err;
  }

  const saved = await confirmUploadWithBlob(row.id, { url: blob.url, sizeBytes: blob.size });
  return { id: saved.id, url: viewUrl(saved) };
});
