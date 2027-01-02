import type { AdminCategoryOption, EditorPhoto, VariationSet } from "@/types/admin";
import type { AdminCategoryDetail, AdminProductDetail, ProductInput } from "@/types/services";

/* Client-safe helpers for the admin product pages (data comes from /api/admin through src/queries/admin.ts). */

/* "data:image/jpeg;base64,…" (what fitImage returns) → a File ready for useUpload */
export function dataUrlToFile(dataUrl: string, name: string) {
  const [head, body = ""] = dataUrl.split(",");
  const type = /data:([^;]+)/.exec(head)?.[1] ?? "image/jpeg";
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  const base = name.replace(/\.[^.]+$/, "") || "photo";
  return new File([bytes], `${base}.${type === "image/png" ? "png" : "jpg"}`, { type });
}

/* the admin categories list as the product editor's category and section selects */
export const toCategoryOptions = (list: AdminCategoryDetail[]): AdminCategoryOption[] =>
  list.map((c) => ({ slug: c.slug, name: c.name, groups: c.groups.map((g) => g.name) }));

/* variations a product can use: sets still without choices are left out */
export const usableVariations = (list: VariationSet[]) => list.filter((v) => v.choices.length > 0);

/* saved photos as editor photos */
export const toEditorPhotos = (product?: AdminProductDetail): EditorPhoto[] =>
  (product?.photos ?? []).map((p, i) => ({ key: `saved-${i}-${p.url}`, url: p.url, name: p.alt || `Photo ${i + 1}` }));

/* editor photos as the API's picture list: an upload id for new ones, the address for saved ones */
export const toPhotoInput = (photos: EditorPhoto[]): ProductInput["photos"] =>
  photos.map((p) => (p.uploadId ? { uploadId: p.uploadId, alt: p.name } : { url: p.url, alt: p.name }));

/* The Features box, one per line, as the product's list. Pasted markers ("1. ", "- ", "•"), a "Features:"
   heading, blank lines and repeats are left out; a marker needs a space after it, so "1.5mm board" stays whole. */
export function toFeatures(text: string): string[] {
  const lines = text.split("\n").map((l) => l.trim().replace(/^(?:(?:\d{1,2}[.)]|[-–*])\s+|•\s*)/, ""));
  return [...new Set(lines.filter((l) => l && !/^(?:key )?features\s*:?$/i.test(l)))];
}
