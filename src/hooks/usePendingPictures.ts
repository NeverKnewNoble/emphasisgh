"use client";

import { useUpload } from "@/hooks/useUpload";
import type { UsePendingPicturesResult } from "@/types/queries";
import type { UploadKind } from "@/types/services";
import { dataUrlToFile } from "@/utils/admin";
import { isPendingPicture } from "@/utils/pictures";

/*
  Admin pictures go to Vercel Blob only when the form is saved, so pictures the admin
  tries and then abandons (or re-fits) never fill the store. Call upload() in the save,
  before writing the record, and keep the returned address in the form state so a
  "Try again" after a failed save doesn't upload the same picture twice.
*/
export function usePendingPictures(kind: UploadKind): UsePendingPicturesResult {
  const uploader = useUpload(kind);

  const upload = async (value: string | undefined, name = "picture") => {
    if (!isPendingPicture(value)) return value;
    return (await uploader.upload(dataUrlToFile(value, name))).url;
  };

  return {
    upload,
    uploadAll: async (values, name) => {
      const out: string[] = [];
      for (const v of values) out.push((await upload(v, name)) ?? v); // one at a time: useUpload runs one upload
      return out;
    },
    progress: uploader.progress,
    isUploading: uploader.isUploading,
  };
}
