import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { BlobAccessType } from "@vercel/blob";
import type { Viewer } from "@/types/api/session";
import type { UploadKind, UploadRequestInput } from "@/types/api/uploads";
import { extOf, isStaff } from "@/utils/api/uploads";
import { ApiError } from "./errors";

/*
  Upload rules (docs/03 uploadsService, docs/02 section 3.6), shared by
  /api/uploads, /api/uploads/[id]/complete and /api/uploads/[id]/file.
  Files go from the browser straight to Vercel Blob; these routes only hand out
  a scoped client token and record the result.
*/

export const UPLOAD_KINDS = [
  "design_file",
  "product_image",
  "category_image",
  "slide_image",
  "ready_image",
  "deal_image",
  "avatar_image",
  "product_video",
] as const;

/* Same numbers as DesignUpload.tsx */
export const MAX_FILES = 10;
export const MAX_IMAGE_MB = 25;
export const MAX_VIDEO_MB = 100;
/* Profile photos (same number as ProfilePhoto.tsx) */
export const MAX_AVATAR_MB = 5;
/* A product's video (same number as ProductEditor.tsx) */
export const MAX_PRODUCT_VIDEO_MB = 50;
const MB = 1024 * 1024;

/* How long a started upload may take before its token is refused */
export const UPLOAD_WINDOW_SECONDS = 60 * 60;

/* Guests may start this many design uploads per IP per hour */
export const DESIGN_UPLOADS_PER_HOUR = 30;

/* Each account may start this many profile photo uploads per hour */
export const AVATAR_UPLOADS_PER_HOUR = 20;

/* Customer design files: pictures, video, PDF and the usual print-shop source files */
const DESIGN_EXTS = ["ai", "eps", "psd", "cdr"];
const DESIGN_MIME_EXACT = new Set([
  "application/pdf",
  "application/postscript",
  "application/illustrator",
  "application/vnd.adobe.illustrator",
  "application/eps",
  "application/x-eps",
  "image/vnd.adobe.photoshop",
  "application/x-photoshop",
  "application/photoshop",
  "application/psd",
  "application/cdr",
  "application/x-cdr",
  "application/coreldraw",
  "application/x-coreldraw",
  "image/x-cdr",
]);
/* Staff pictures are fitted in the browser first (utils/imageFit.ts) */
const PICTURE_MIME = ["image/jpeg", "image/png", "image/webp"];
/* the video types every current browser plays; iPhone .mov files often don't */
const VIDEO_MIME = ["video/mp4", "video/webm"];

const PREFIX: Record<UploadKind, string> = {
  design_file: "designs",
  product_image: "products",
  category_image: "categories",
  slide_image: "slides",
  ready_image: "ready",
  deal_image: "deals",
  avatar_image: "avatars",
  product_video: "videos",
};

export const uploadRequestInput = z.object({
  kind: z.enum(UPLOAD_KINDS),
  filename: z.string().trim().min(1).max(200),
  /* the browser's File.type; may be empty for .ai/.eps/.psd/.cdr */
  mimeType: z.string().trim().max(120).default(""),
  size: z.number().int().positive(),
});

/* Which caller may start an upload of this kind */
export function assertMayUpload(kind: UploadKind, viewer: Viewer | null) {
  if (kind === "design_file") return;
  if (!viewer) throw new ApiError("UNAUTHENTICATED", "Please sign in.");
  /* any signed-in account may upload its own profile photo */
  if (kind === "avatar_image") return;
  if (!isStaff(viewer)) throw new ApiError("FORBIDDEN", "Staff only.");
}

/*
  Which caller may touch an existing upload row (token, complete): staff always;
  otherwise the account that started it, or anyone holding the id of a guest upload
  (the id is a random UUID only handed to the browser that started it).
*/
export function assertOwnsUpload(row: { kind: UploadKind; userId: string | null }, viewer: Viewer | null) {
  if (isStaff(viewer)) return;
  if (row.kind === "avatar_image") {
    if (!viewer) throw new ApiError("UNAUTHENTICATED", "Please sign in.");
    if (row.userId !== viewer.id) throw new ApiError("FORBIDDEN", "This upload belongs to another account.");
    return;
  }
  if (row.kind !== "design_file") throw new ApiError(viewer ? "FORBIDDEN" : "UNAUTHENTICATED", "Staff only.");
  if (row.userId && row.userId !== viewer?.id) throw new ApiError("FORBIDDEN", "This upload belongs to another account.");
}

/*
  Checks type and size for the kind. Returns the content type the browser must
  upload with (an empty or generic type becomes application/octet-stream for
  design source files) and the size cap.
*/
export function checkFile(input: UploadRequestInput): { contentType: string; maxBytes: number } {
  const mime = input.mimeType.toLowerCase();
  const bad = (message: string, field: "mimeType" | "size" = "mimeType"): never => {
    throw new ApiError("VALIDATION", message, { [field]: message });
  };

  let contentType = mime;
  let maxBytes = MAX_IMAGE_MB * MB;

  if (input.kind === "design_file") {
    const generic = !mime || mime === "application/octet-stream";
    if (mime.startsWith("video/")) maxBytes = MAX_VIDEO_MB * MB;
    else if (mime.startsWith("image/") || DESIGN_MIME_EXACT.has(mime)) {
      /* fine */
    } else if (generic && DESIGN_EXTS.includes(extOf(input.filename))) contentType = "application/octet-stream";
    else bad("Send photos, logos, videos or PDFs (AI, EPS, PSD and CDR files work too).");
  } else if (input.kind === "product_video") {
    if (!VIDEO_MIME.includes(mime)) bad("Videos must be MP4 or WebM.");
    maxBytes = MAX_PRODUCT_VIDEO_MB * MB;
  } else if (!PICTURE_MIME.includes(mime)) bad("Pictures must be JPEG, PNG or WebP.");
  else if (input.kind === "avatar_image") maxBytes = MAX_AVATAR_MB * MB;

  if (input.size > maxBytes)
    bad(`${input.filename} is over ${maxBytes / MB} MB.`, "size");
  return { contentType, maxBytes };
}

/* Storage key like "designs/2026/12/{uuid}-{safe-name}" */
export function makeStorageKey(kind: UploadKind, filename: string) {
  const now = new Date();
  const ext = extOf(filename);
  const base = (ext ? filename.slice(0, -(ext.length + 1)) : filename)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "file";
  const safeExt = ext.replace(/[^a-z0-9]/g, "").slice(0, 10);
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${PREFIX[kind]}/${now.getUTCFullYear()}/${month}/${randomUUID()}-${base}${safeExt ? `.${safeExt}` : ""}`;
}

/*
  Where a kind is stored. Vercel Blob access is chosen per store, so customer
  design files go to a private store when BLOB_PRIVATE_READ_WRITE_TOKEN is set
  (served to staff through /api/uploads/[id]/file). Without it they fall back to
  the main public store, where they are reachable only by their unguessable URL.
  Product, category, slide, ready-made, deal and profile pictures and product videos are always public.
*/
export function storeFor(kind: UploadKind): { access: BlobAccessType; token: string } {
  const main = process.env.BLOB_READ_WRITE_TOKEN;
  const priv = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (kind === "design_file" && priv) return { access: "private", token: priv };
  if (!main) throw new Error("BLOB_READ_WRITE_TOKEN is not set.");
  return { access: "public", token: main };
}

/* The Blob webhook can only reach a public address; locally /complete does the confirming */
export const canReceiveBlobCallback = () => Boolean(process.env.VERCEL_BLOB_CALLBACK_URL) || process.env.VERCEL === "1";

/* Throws if a pending row is too old to keep uploading to */
export function assertStillOpen(row: { confirmed: boolean; createdAt: Date }) {
  if (row.confirmed) throw new ApiError("CONFLICT", "This upload is already finished.");
  if (Date.now() - row.createdAt.getTime() > UPLOAD_WINDOW_SECONDS * 1000)
    throw new ApiError("UNPROCESSABLE", "This upload has expired. Please pick the file again.");
}

export const uuidSchema = z.uuid();
