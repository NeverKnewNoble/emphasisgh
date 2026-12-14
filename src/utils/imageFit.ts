import type { PhotoFit, PhotoShape } from "@/types/site";

/* Standard picture sizes, so every upload lands at the same size and shape and nothing
   has to be resized by hand before uploading. */
export const PHOTO_SIZES: Record<PhotoShape, { width: number; height: number; label: string }> = {
  square: { width: 1200, height: 1200, label: "Square, 1200 × 1200" },
  portrait: { width: 1200, height: 1500, label: "Portrait, 1200 × 1500" },
  landscape: { width: 1600, height: 1200, label: "Landscape, 1600 × 1200" },
};

export const FIT_LABELS: Record<PhotoFit, { label: string; detail: string }> = {
  contain: { label: "Fit the whole photo", detail: "Nothing is cut off; empty edges are filled with white." },
  cover: { label: "Fill and crop", detail: "Fills the frame; the edges of the photo may be trimmed." },
};

export interface FitOptions {
  width: number;
  height: number;
  fit: PhotoFit;
  /* colour behind "contain" photos */
  background?: string;
}

function load(file: Blob) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file couldn't be read as a picture."));
    };
    img.src = url;
  });
}

/* Resizes a picture onto a canvas of the given size and returns it as a JPEG data address,
   which can be saved and shown anywhere. "contain" shows all of it on a plain background;
   "cover" fills the frame and trims the overflow from the centre. */
export async function fitImage(file: Blob, { width, height, fit, background = "#ffffff" }: FitOptions) {
  const img = await load(file);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't resize pictures.");

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";

  const scale = fit === "cover" ? Math.max(width / img.width, height / img.height) : Math.min(width / img.width, height / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);

  return canvas.toDataURL("image/jpeg", 0.85);
}

export const isPicture = (file: File) => /^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type);
