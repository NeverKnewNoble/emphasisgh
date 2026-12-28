import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { handle } from "../../../_lib/http";
import { notFound } from "../../../_lib/errors";
import { storeFor, uuidSchema } from "../../../_lib/uploads";
import { isPrivateBlobUrl } from "@/utils/api/uploads";
import { findUploadById } from "@/db/queries/uploads-routes";

/* Types a browser may show inline; everything else (SVG, AI, PSD, …) is sent as a download */
const INLINE = /^(image\/(jpeg|png|webp|gif|avif)|application\/pdf|video\/[\w.+-]+)$/;

/*
  GET /api/uploads/[id]/file (staff) — opens an uploaded file, for the admin order view.
  Public blobs redirect to their URL; private design files are streamed through here.
  ?download=1 forces a download with the original file name.
*/
export const GET = handle<RouteContext<"/api/uploads/[id]/file">, "staff">("staff", async (req, ctx) => {
  const id = uuidSchema.safeParse((await ctx.params).id);
  if (!id.success) throw notFound("That file");
  const row = await findUploadById(id.data);
  if (!row || !row.confirmed || !row.url) throw notFound("That file");

  if (!isPrivateBlobUrl(row.url)) return NextResponse.redirect(row.url, 302);

  const file = await get(row.url, { access: "private", token: storeFor(row.kind).token });
  if (!file || file.statusCode !== 200) throw notFound("That file");

  const type = file.blob.contentType || row.mimeType;
  const inline = req.nextUrl.searchParams.get("download") !== "1" && INLINE.test(type);
  const name = row.filename.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return new Response(file.stream, {
    headers: {
      "content-type": type,
      "content-length": String(file.blob.size),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox; default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'",
    },
  });
});
