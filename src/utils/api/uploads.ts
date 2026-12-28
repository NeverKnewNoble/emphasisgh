import type { Viewer } from "@/types/api/session";

export const isStaff = (viewer: Viewer | null) => viewer?.role === "staff" || viewer?.role === "owner";

/* "Logo.Final.PSD" → "psd"; "" when there is no extension */
export const extOf = (filename: string) => {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(dot + 1).toLowerCase() : "";
};

/* Private store URLs look like https://{store}.private.blob.vercel-storage.com/… */
export const isPrivateBlobUrl = (url: string) => {
  try {
    return new URL(url).hostname.split(".")[1] === "private";
  } catch {
    return false;
  }
};

/* The address a browser can open: the blob itself, or the staff-only proxy for private files */
export const viewUrl = (row: { id: string; url: string }) =>
  isPrivateBlobUrl(row.url) ? `/api/uploads/${row.id}/file` : row.url;
