"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { uploadService, type ApiError } from "@/services";
import type { UseUploadResult } from "@/types/queries";
import type { UploadKind } from "@/types/services";

/*
  Uploads one file through uploadService.uploadFile (Vercel Blob client upload).
  Call upload(file) inside try/catch. A cancelled upload throws an ApiError with code ABORTED,
  which is not kept as `error`, so it isn't shown as a failure. Nothing is cached:
  store the returned { id, url } in the form that owns the file.
*/
export function useUpload(kind: UploadKind): UseUploadResult {
  const [progress, setProgress] = useState(0);
  const controller = useRef<AbortController | null>(null);

  const mutation = useMutation<Awaited<ReturnType<typeof uploadService.uploadFile>>, ApiError, File>({
    mutationFn: (file) => {
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;
      setProgress(0);
      return uploadService.uploadFile(kind, file, { signal: ctrl.signal, onProgress: setProgress });
    },
    onSettled: () => {
      controller.current = null;
    },
  });

  return {
    upload: (file) => mutation.mutateAsync(file),
    cancel: () => controller.current?.abort(),
    reset: () => {
      mutation.reset();
      setProgress(0);
    },
    progress,
    isUploading: mutation.isPending,
    error: mutation.error && !mutation.error.is("ABORTED") ? mutation.error : null,
  };
}
