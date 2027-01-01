import type { PhotoFit, PictureSize } from "@/types/site";

/* Where a picture sits in its frame, and the colour of one of its pixels (PositionFrame) */

/* how much a picture is scaled to fit its frame, as object-fit does it */
const scaleFor = (frame: PictureSize, picture: PictureSize, fit: PhotoFit) => {
  const sx = frame.width / picture.width;
  const sy = frame.height / picture.height;
  return fit === "cover" ? Math.max(sx, sy) : Math.min(sx, sy);
};

/* the spare room on each side: negative when the picture is larger than the frame ("cover") */
export const spareRoom = (frame: PictureSize, picture: PictureSize, fit: PhotoFit) => {
  const scale = scaleFor(frame, picture, fit);
  return { x: frame.width - picture.width * scale, y: frame.height - picture.height * scale };
};

/* The picture's own pixel under a point of the frame. `at` is object-position in percent.
   Null on the empty bands beside a "contain" picture. */
export function pixelUnder(point: { x: number; y: number }, frame: PictureSize, picture: PictureSize, fit: PhotoFit, at: { x: number; y: number }) {
  const scale = scaleFor(frame, picture, fit);
  const room = spareRoom(frame, picture, fit);
  const x = Math.floor((point.x - (room.x * at.x) / 100) / scale);
  const y = Math.floor((point.y - (room.y * at.y) / 100) / scale);
  return x >= 0 && y >= 0 && x < picture.width && y < picture.height ? { x, y } : null;
}

/* Loads a picture once and returns a function that reads any pixel of it as "#rrggbb".
   "reload" skips the browser's cache: a copy cached by an <img> may lack the header that lets us read it.
   See-through parts read as the colour shown behind the picture. */
export async function loadPixels(src: string, behind: string, signal: AbortSignal) {
  const res = await fetch(src, { cache: "reload", signal });
  if (!res.ok) throw new Error(`The picture couldn't be loaded (${res.status} ${res.statusText}).`);
  const bitmap = await createImageBitmap(await res.blob());
  const size = { width: bitmap.width, height: bitmap.height };
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser can't read the colours of a picture.");
  ctx.fillStyle = behind;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const read = (x: number, y: number) => `#${[...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  return { size, read };
}
