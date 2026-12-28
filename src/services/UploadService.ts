import { upload } from "@vercel/blob/client";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { ApiError } from "./http/ApiError";
import { errorManager } from "./http/errorManager";
import type { UploadKind, UploadOptions, UploadStart, UploadedFile } from "@/types/services";

export class UploadService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* step 1: POST /api/uploads { kind, filename, mimeType, size } → 201 UploadStart: 400 fields.mimeType / fields.size */
  async start(kind: UploadKind, file: File, signal?: AbortSignal): Promise<UploadStart> {
    try {
      return await this.api.post<UploadStart>("/api/uploads", this.startBody(kind, file), { signal });
    } catch (err) {
      throw errorManager.handle(err, "UploadService.start");
    }
  }

  /* step 3: POST /api/uploads/[id]/complete → { id, url }; safe to call twice */
  async complete(uploadId: string, signal?: AbortSignal): Promise<UploadedFile> {
    try {
      return await this.api.post<UploadedFile>(`/api/uploads/${seg(uploadId)}/complete`, undefined, { signal });
    } catch (err) {
      throw errorManager.handle(err, "UploadService.complete");
    }
  }

  /* all three steps; returns the id to send with cart lines / product photos */
  async uploadFile(kind: UploadKind, file: File, { onProgress, signal }: UploadOptions = {}): Promise<UploadedFile> {
    try {
      const s = await this.api.post<UploadStart>("/api/uploads", this.startBody(kind, file), { signal });

      try {
        await upload(s.pathname, file, {
          access: s.access,
          contentType: s.contentType, // required: the token only allows this type
          handleUploadUrl: s.handleUploadUrl,
          clientPayload: s.clientPayload,
          multipart: s.multipart,
          abortSignal: signal,
          onUploadProgress: ({ percentage }) => onProgress?.(percentage),
        });
      } catch (err) {
        /* upload() rejects with BlobRequestAbortedError (not a DOMException), so map it here */
        if (signal?.aborted) throw new ApiError("ABORTED", "The upload was cancelled.", 0, {}, undefined, err);
        /* upload() only says "Failed to retrieve the client token" or similar */
        throw new ApiError("UPLOAD", `We couldn't upload ${file.name}. Please try again.`, 0, {}, undefined, err);
      }

      return await this.api.post<UploadedFile>(`/api/uploads/${seg(s.uploadId)}/complete`, undefined, { signal });
    } catch (err) {
      throw errorManager.handle(err, "UploadService.uploadFile");
    }
  }

  /* staff link to open a (possibly private) design file: GET /api/uploads/[id]/file[?download=1] */
  fileUrl(uploadId: string, download = false) {
    return `/api/uploads/${seg(uploadId)}/file${download ? "?download=1" : ""}`;
  }

  private startBody(kind: UploadKind, file: File) {
    /* file.type may be empty for .ai/.eps/.psd/.cdr: the server picks the content type */
    return { kind, filename: file.name, mimeType: file.type, size: file.size };
  }
}
