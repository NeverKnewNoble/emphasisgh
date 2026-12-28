import "server-only";
import { del } from "@vercel/blob";
import { deleteUpload, findUploadByUrl, isPictureInUse } from "@/db/queries/uploads-routes";
import { storeFor } from "./uploads";

/*
  Frees pictures that were replaced or whose banner, deal, category, ready-made item or
  product was deleted: each one nothing else still shows (isPictureInUse, which includes
  past orders) is deleted from Vercel Blob along with its uploads row.
  Call it after the database write has succeeded. It never throws: a Blob hiccup is
  logged and the admin's save or delete still succeeds.
*/
export async function releasePictures(urls: ReadonlyArray<string | null | undefined>) {
  const unique = [...new Set(urls.filter((u): u is string => typeof u === "string" && /^https:\/\//.test(u)))];
  await Promise.all(
    unique.map(async (url) => {
      try {
        if (await isPictureInUse(url)) return;
        const row = await findUploadByUrl(url);
        if (!row) return; // not one of ours (e.g. a seeded picture)
        await del(url, { token: storeFor(row.kind).token });
        await deleteUpload(row.id);
      } catch (err) {
        console.error("[pictures] couldn't delete", url, err);
      }
    }),
  );
}

/* The pictures in `before` that are not in `after`: what an update replaced or removed */
export const droppedPictures = (before: ReadonlyArray<string | null | undefined>, after: ReadonlyArray<string | null | undefined>) =>
  before.filter((u) => u && !after.includes(u));
