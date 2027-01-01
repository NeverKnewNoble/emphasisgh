import type { CropSquare, FitOptions, PhotoFit, PhotoShape, PictureSize } from "@/types/site";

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

/* high enough that the saved copy looks like the original */
const JPEG_QUALITY = 0.92;

/* Draws a picture on a canvas of the given size and returns it as a JPEG data address */
function toJpeg(img: HTMLImageElement, width: number, height: number, background: string, box: { x: number; y: number; w: number; h: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't resize pictures.");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, box.x, box.y, box.w, box.h);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

/* Keeps a picture's own shape and only makes it smaller, to at most maxSide pixels on its long side.
   Nothing is cropped or enlarged: the page decides how it fits (object-fit). */
export async function shrinkImage(file: Blob, maxSide: number) {
  const img = await load(file);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  return toJpeg(img, w, h, "#ffffff", { x: 0, y: 0, w, h });
}

/* Resizes a picture onto a canvas of the given size and returns it as a JPEG data address,
   which can be saved and shown anywhere. "contain" shows all of it on a plain background;
   "cover" fills the frame and trims the overflow from the centre. */
export async function fitImage(file: Blob, { width, height, fit, background = "#ffffff" }: FitOptions) {
  const img = await load(file);
  const scale = fit === "cover" ? Math.max(width / img.width, height / img.height) : Math.min(width / img.width, height / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  return toJpeg(img, width, height, background, { x: (width - w) / 2, y: (height - h) / 2, w, h });
}

/* ---------- Cropping a square out of a photo ---------- */

/* profile photos are saved at this size: plenty for the largest avatar, small to load */
const CROP_SIZE = 512;
/* the closest zoom: fewer pixels than this, enlarged to CROP_SIZE, would look blurry */
const MIN_CROP_SIDE = 256;

/* The smallest and largest square a photo allows. They are equal when it is too small to zoom in. */
export function cropSides({ width, height }: PictureSize) {
  const max = Math.min(width, height);
  return { min: Math.min(MIN_CROP_SIDE, max), max };
}

/* Keeps a square inside the photo and within the zoom limits */
export function keepInside(photo: PictureSize, { x, y, side }: CropSquare): CropSquare {
  const { min, max } = cropSides(photo);
  const s = Math.min(max, Math.max(min, side));
  return {
    x: Math.min(photo.width - s, Math.max(0, x)),
    y: Math.min(photo.height - s, Math.max(0, y)),
    side: s,
  };
}

/* Where a new photo starts. Tall ones usually show the whole person, so they start closer in at
   the top, where the face is; the rest start in the middle with no extra zoom. */
export function startSquare(photo: PictureSize): CropSquare {
  const tall = photo.height >= photo.width * 1.2;
  const { side } = keepInside(photo, { x: 0, y: 0, side: tall ? photo.width / 1.5 : photo.width });
  return { x: (photo.width - side) / 2, y: tall ? 0 : (photo.height - side) / 2, side };
}

/* Cuts the square out of a picture and returns it as a 512 x 512 JPEG data address */
export async function cropImage(file: Blob, { x, y, side }: CropSquare) {
  const img = await load(file);
  const scale = CROP_SIZE / side;
  return toJpeg(img, CROP_SIZE, CROP_SIZE, "#ffffff", { x: -x * scale, y: -y * scale, w: img.width * scale, h: img.height * scale });
}

export const isPicture = (file: File) => /^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type);
