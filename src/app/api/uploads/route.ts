import { NextResponse, type NextRequest } from "next/server";
import { BlobError } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { body, clientIp, created, handle, rateLimit } from "../_lib/http";
import { ApiError, notFound } from "../_lib/errors";
import {
  AVATAR_UPLOADS_PER_HOUR,
  DESIGN_UPLOADS_PER_HOUR,
  UPLOAD_WINDOW_SECONDS,
  assertMayUpload,
  assertOwnsUpload,
  assertStillOpen,
  canReceiveBlobCallback,
  checkFile,
  makeStorageKey,
  storeFor,
  uploadRequestInput,
  uuidSchema,
} from "../_lib/uploads";
import { isStaff } from "@/utils/api/uploads";
import { insertUpload } from "@/db/queries/uploads";
import { confirmUploadWithBlob, findUploadById } from "@/db/queries/uploads-routes";

type Ctx = RouteContext<"/api/uploads">;

/* Vercel Blob's client `upload()` switches to multipart above this size */
const MULTIPART_ABOVE = 25 * 1024 * 1024;

/*
  POST /api/uploads does three jobs, told apart by the JSON body:
  1. { kind, filename, mimeType, size }        -> start an upload (docs/02 3.6)
  2. { type: "blob.generate-client-token", … } -> `upload()` from @vercel/blob/client asking for a token
  3. { type: "blob.upload-completed", … }      -> Vercel Blob's server calling back when the upload is done
*/
export async function POST(req: NextRequest, ctx: Ctx) {
  const peek = (await req.clone().json().catch(() => null)) as { type?: unknown } | null;
  if (peek?.type === "blob.generate-client-token") return issueToken(req, ctx);
  if (peek?.type === "blob.upload-completed") return blobCallback(req, ctx);
  return startUpload(req, ctx);
}

/* 1. Checks the file, saves a pending row and tells the browser where to upload it */
const startUpload = handle<Ctx, "public">("public", async (req, _ctx, viewer) => {
  const input = await body(req, uploadRequestInput);
  assertMayUpload(input.kind, viewer);
  if (input.kind === "design_file" && !isStaff(viewer))
    rateLimit(`uploads:${clientIp(req)}`, DESIGN_UPLOADS_PER_HOUR, 60 * 60 * 1000);
  if (input.kind === "avatar_image" && viewer)
    rateLimit(`uploads:avatar:${viewer.id}`, AVATAR_UPLOADS_PER_HOUR, 60 * 60 * 1000);

  const { contentType } = checkFile(input);
  const { access } = storeFor(input.kind);
  const row = await insertUpload({
    kind: input.kind,
    storageKey: makeStorageKey(input.kind, input.filename),
    url: "",
    filename: input.filename,
    mimeType: contentType,
    sizeBytes: input.size,
    userId: viewer?.id ?? null,
    confirmed: false,
  });

  return created({
    uploadId: row.id,
    /* pass these straight to upload(pathname, file, { access, contentType, handleUploadUrl, clientPayload, multipart }) */
    pathname: row.storageKey,
    access,
    contentType,
    handleUploadUrl: "/api/uploads",
    clientPayload: row.id,
    multipart: input.size > MULTIPART_ABOVE,
    expiresIn: UPLOAD_WINDOW_SECONDS,
  });
});

/* 2. A client token scoped to exactly this row: its pathname, type and size */
const issueToken = handle<Ctx, "public">("public", async (req, _ctx, viewer) => {
  const event = (await req.json()) as HandleUploadBody;
  if (event.type !== "blob.generate-client-token") throw new ApiError("VALIDATION", "Unexpected upload event.");
  const id = uuidSchema.safeParse(event.payload.clientPayload);
  if (!id.success) throw new ApiError("VALIDATION", "Start the upload first.");
  const row = await findUploadById(id.data);
  if (!row) throw notFound("That upload");
  assertOwnsUpload(row, viewer);
  assertStillOpen(row);

  const store = storeFor(row.kind);
  const result = await handleUpload({
    request: req,
    body: event,
    token: store.token,
    onBeforeGenerateToken: async (pathname) => {
      if (pathname !== row.storageKey) throw new ApiError("FORBIDDEN", "That file name doesn't match the upload.");
      return {
        allowedContentTypes: [row.mimeType],
        maximumSizeInBytes: row.sizeBytes,
        validUntil: row.createdAt.getTime() + UPLOAD_WINDOW_SECONDS * 1000,
        addRandomSuffix: false,
        allowOverwrite: false,
        tokenPayload: row.id,
      };
    },
    /* only when Vercel Blob can reach us; locally the browser calls /complete instead */
    ...(canReceiveBlobCallback() && { onUploadCompleted: async () => {} }),
  });
  /* upload() expects the bare { type, clientToken } body, not { data } */
  return NextResponse.json(result);
});

/*
  3. Called by Vercel's servers: no Origin header and no session, so the only proof
  is handleUpload's signature check (signed with the store's read-write token).
*/
const blobCallback = handle<Ctx, "public">(
  "public",
  async (req) => {
    const event = (await req.json()) as HandleUploadBody;
    if (event.type !== "blob.upload-completed") throw new ApiError("VALIDATION", "Unexpected upload event.");
    const id = uuidSchema.safeParse(event.payload.tokenPayload);
    if (!id.success) throw new ApiError("VALIDATION", "Missing upload id.");
    const row = await findUploadById(id.data);
    if (!row) throw notFound("That upload");

    try {
      const result = await handleUpload({
        request: req,
        body: event,
        token: storeFor(row.kind).token,
        onBeforeGenerateToken: async () => {
          throw new ApiError("VALIDATION", "Unexpected upload event.");
        },
        onUploadCompleted: async ({ blob }) => {
          if (blob.pathname !== row.storageKey) throw new ApiError("FORBIDDEN", "Upload path mismatch.");
          if (!row.confirmed) await confirmUploadWithBlob(row.id, { url: blob.url });
        },
      });
      return NextResponse.json(result);
    } catch (err) {
      /* bad or missing x-vercel-signature */
      if (err instanceof BlobError) throw new ApiError("FORBIDDEN", "Bad upload callback signature.");
      throw err;
    }
  },
  { skipOrigin: true },
);
