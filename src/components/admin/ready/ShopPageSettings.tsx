"use client";

import { useId, useState } from "react";
import ImagePicker from "@/components/admin/ImagePicker";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { useSaveShopPage } from "@/hooks/useReadySections";
import type { ShopPageSettingsProps } from "@/types/admin";
import type { ShopPage } from "@/types/site";
import { saveFailure } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { isPendingPicture } from "@/utils/pictures";
import { READY_MADE_PHOTO } from "@/utils/sampleData";
import { notify } from "@/utils/toast";
import { primaryButton } from "@/utils/ui";

const viewShop = { label: "View the Shop page", onClick: () => window.open("/ready-made", "_blank", "noopener") };

/* The banner at the top of the Shop page (/ready-made): picture, heading and introduction, saved on their own */
export default function ShopPageSettings({ initial }: ShopPageSettingsProps) {
  const id = useId();
  const savePage = useSaveShopPage();
  const pictures = usePendingPictures("ready_image");
  const toastId = `${id}-save`;
  const [page, setPage] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string | null>(null);
  const dirty = JSON.stringify(page) !== JSON.stringify(saved);
  const set = (patch: Partial<ShopPage>) => {
    setPage((p) => ({ ...p, ...patch }));
    setNote(null);
  };

  /* A picture chosen since the last save goes to storage first. Its address goes back into the
     form (and into `ready`, which "Try again" saves), so a failed save never uploads it twice. */
  const save = async (next: ShopPage) => {
    let ready = next;
    try {
      if (isPendingPicture(next.image)) {
        notify.loading("Uploading picture…", { id: toastId });
        ready = { ...ready, image: await pictures.upload(next.image, "shop-banner") };
        const done = ready;
        setPage((p) => (p.image === next.image ? { ...p, image: done.image } : p));
      }
      const result = await savePage.mutateAsync({ image: ready.image ?? null, title: ready.title, intro: ready.intro });
      setSaved(result);
      setPage(result);
      setErrors({});
      setNote("Shop page banner saved.");
      notify.success("Shop page banner saved", { id: toastId, description: result.title, action: viewShop });
    } catch (err) {
      const failed = saveFailure(err);
      setErrors(failed.fields);
      setNote(Object.keys(failed.fields).length ? null : failed.message);
      if (Object.keys(failed.fields).length) notify.error(err, { id: toastId, title: "Check the highlighted fields" });
      else notify.error(err, { id: toastId, title: "Couldn’t save the Shop page banner", retry: () => void save(ready) });
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pictures.isUploading || savePage.isPending) return;
        const next = { ...page, title: page.title.trim(), intro: page.intro.trim() };
        const errs: Record<string, string> = {};
        if (!next.title) errs.title = "Give the Shop page a heading.";
        else if (next.title.length > 80) errs.title = "Keep the heading under 80 characters.";
        if (next.intro.length > 300) errs.intro = "Keep the introduction under 300 characters.";
        setErrors(errs);
        if (Object.keys(errs).length) {
          notify.warning("Check the highlighted fields", { id: "admin-form-check" });
          document.getElementById(`${id}-${Object.keys(errs)[0]}`)?.focus();
          return;
        }
        void save(next);
      }}
      aria-labelledby={`${id}-heading`}
      className={`${adminPanel} mb-8 p-5`}
    >
      <h2 id={`${id}-heading`} className="text-[17px] font-bold">
        Shop page banner
      </h2>
      <p className="mt-1 text-[15px] text-graphite">The picture and words at the top of the Shop page.</p>
      <div className="mt-4 grid gap-4">
        <div>
          <label htmlFor={`${id}-title`} className={adminLabel}>
            Heading
          </label>
          <input
            id={`${id}-title`}
            value={page.title}
            maxLength={80}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Shop"
            aria-invalid={!!errors.title || undefined}
            className={adminInput}
          />
          {errors.title && <p className={adminError}>{errors.title}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-intro`} className={adminLabel}>
            Introduction <span className="font-normal text-graphite">(optional)</span>
          </label>
          <textarea
            id={`${id}-intro`}
            rows={2}
            maxLength={300}
            value={page.intro}
            onChange={(e) => set({ intro: e.target.value })}
            aria-invalid={!!errors.intro || undefined}
            className={adminTextarea}
          />
          {errors.intro ? (
            <p className={adminError}>{errors.intro}</p>
          ) : (
            <p className="mt-1.5 text-[14px] text-graphite">{page.intro.length} of 300 characters.</p>
          )}
        </div>
        <ImagePicker
          kind="ready_image"
          label="Banner picture (optional)"
          hint="Best at 1920 × 400. The heading sits on the left, so keep the subject and any words on the right, away from the top and bottom edges. Leave it empty to use the standard clothing photo. Any size works:"
          value={page.image || undefined}
          onChange={(image) => set({ image: image || undefined })}
          width={1920}
          height={400}
          placeholder={
            // eslint-disable-next-line @next/next/no-img-element -- the stock photo used while none is set
            <img src={READY_MADE_PHOTO.src} alt="" className="h-full w-full object-cover opacity-60" />
          }
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!dirty || pictures.isUploading || savePage.isPending} className={`${primaryButton} disabled:opacity-40`}>
          {pictures.isUploading ? `Uploading picture… ${Math.round(pictures.progress)}%` : savePage.isPending ? "Saving…" : "Save banner"}
        </button>
        <p role="status" className="text-[15px] font-semibold text-cyan-ink">
          {note}
        </p>
      </div>
    </form>
  );
}
