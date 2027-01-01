"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import ImagePicker from "@/components/admin/ImagePicker";
import { useCollectionWrites, useSavePromoPage } from "@/hooks/useAdminContent";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { adminQueries, promotionsCollection } from "@/queries/admin";
import { adminPromotionsService } from "@/services";
import type { SalePageSettingsProps } from "@/types/admin";
import type { PromoDeal, PromoPage } from "@/types/site";
import { saveFailure } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea, move } from "@/utils/adminUi";
import { formatCedi, pluralise } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { dealLabel } from "@/utils/siteContent";
import { notify } from "@/utils/toast";
import { primaryButton, textLink } from "@/utils/ui";
import ColorChip from "../slides/ColorChip";
import { AddButton, TileGrid } from "../collection/AdminTiles";
import { QueryErrorNote } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import SalePageSkeleton from "@/components/skeleton/admin/SalePageSkeleton";
import TileGridSkeleton from "@/components/skeleton/admin/TileGridSkeleton";

/* ink, the sale header's own colour */
const SALE_COLOR = "#111111";

const viewSale = { label: "View sale page", onClick: () => window.open("/sale", "_blank", "noopener") };

/* an empty field counts the same as a missing one, so a cleared picture doesn't look like a change */
const snapshot = (page: PromoPage) => JSON.stringify(page, (_key, value) => (value === "" ? undefined : value));

/* Title, introduction, end date and pictures of the /sale page, saved on their own */
function SalePageSettings({ initial }: SalePageSettingsProps) {
  const id = useId();
  const savePage = useSavePromoPage();
  const pictures = usePendingPictures("deal_image");
  const toastId = `${id}-save`;
  const [page, setPage] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string | null>(null);
  const dirty = snapshot(page) !== snapshot(saved);
  const set = (patch: Partial<PromoPage>) => {
    setPage((p) => ({ ...p, ...patch }));
    setNote(null);
  };

  /* The background colour, from its palette or picked from the banner picture. The picture takes
     focus when picking starts (PositionFrame); stopping gives it back to the colour's chip. */
  const colorId = `${id}-fillColor`;
  const [colorOpen, setColorOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const stopPicking = () => {
    setPicking(false);
    document.getElementById(colorId)?.focus();
  };

  /* Pictures chosen since the last save go to storage first, one at a time. Each address goes back into
     the form (and into `ready`, which "Try again" saves) straight away, so a failed save never uploads one twice. */
  const save = async (next: PromoPage) => {
    let ready = next;
    try {
      for (const [field, name] of [["image", "sale-banner"], ["blockImage", "sale-block"]] as const) {
        const chosen = next[field];
        if (!isPendingPicture(chosen)) continue;
        notify.loading("Uploading picture…", { id: toastId });
        const url = await pictures.upload(chosen, name);
        ready = { ...ready, [field]: url };
        setPage((p) => (p[field] === chosen ? { ...p, [field]: url } : p));
      }
      const result = await savePage.mutateAsync(ready);
      setSaved(result);
      setPage(result);
      setErrors({});
      setNote("Sale page saved.");
      notify.success("Sale page saved", { id: toastId, description: result.title, action: viewSale });
    } catch (err) {
      const failed = saveFailure(err);
      /* only the title and the colour have their own error line; the rest goes in the note */
      setErrors(failed.fields);
      setNote(failed.fields.title || failed.fields.fillColor ? null : failed.message);
      if (Object.keys(failed.fields).length) notify.error(err, { id: toastId, title: "Check the highlighted fields" });
      else notify.error(err, { id: toastId, title: "Couldn’t save the sale page", retry: () => void save(ready) });
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pictures.isUploading || savePage.isPending) return;
        if (!page.title.trim()) {
          notify.warning("Check the highlighted fields", { id: "admin-form-check" });
          return setErrors({ title: "Give the sale page a title." });
        }
        setErrors({});
        void save(page);
      }}
      aria-labelledby={`${id}-heading`}
      className={`${adminPanel} mb-8 p-5`}
    >
      <h2 id={`${id}-heading`} className="text-[17px] font-bold">
        Sale page
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor={`${id}-title`} className={adminLabel}>
            Title
          </label>
          <input
            id={`${id}-title`}
            value={page.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Promotions"
            aria-invalid={!!errors.title || undefined}
            className={adminInput}
          />
          {errors.title && <p className={adminError}>{errors.title}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-ends`} className={adminLabel}>
            Ends on <span className="font-normal text-graphite">(optional)</span>
          </label>
          <input id={`${id}-ends`} type="date" value={page.endsOn} onChange={(e) => set({ endsOn: e.target.value })} className={adminInput} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-intro`} className={adminLabel}>
            Introduction
          </label>
          <textarea id={`${id}-intro`} rows={2} value={page.intro} onChange={(e) => set({ intro: e.target.value })} className={adminTextarea} />
        </div>
        <div className="sm:col-span-2">
          <ImagePicker
            kind="deal_image"
            label="Banner picture (optional)"
            hint="Best at 1920 × 480. Shown at the top of the promotions page, with the title over the left side, so keep the subject and any words on the right. On phones the sides are cut off more."
            value={page.image || undefined}
            onChange={(image) => {
              setPicking(false);
              set(image ? { image } : { image: "", imageFit: undefined, imagePosition: undefined });
            }}
            /* the shape of the /sale header on a laptop */
            width={1440}
            height={360}
            keepShape={2560}
            fit={page.imageFit}
            onFitChange={(imageFit) => set({ imageFit })}
            position={page.imagePosition}
            onPositionChange={(imagePosition) => set({ imagePosition })}
            fillColor={page.fillColor ?? SALE_COLOR}
            onPick={
              picking
                ? (fillColor) => {
                    set({ fillColor });
                    stopPicking();
                  }
                : undefined
            }
            onPickCancel={stopPicking}
          />
          <div className="mt-4">
            <p className="mb-1.5 text-[14px] text-graphite">Behind the title, over the left of the picture, and in any space beside it. The words turn black or white to stay readable.</p>
            <div className="flex">
              <ColorChip
                id={colorId}
                label="Background colour"
                value={page.fillColor}
                defaultColor={SALE_COLOR}
                error={errors.fillColor}
                open={colorOpen}
                onOpenChange={(open) => {
                  setColorOpen(open);
                  if (open) setPicking(false);
                }}
                onChange={(fillColor) => set({ fillColor })}
                onPickFromPicture={page.image ? () => setPicking(true) : undefined}
              />
            </div>
          </div>
        </div>
        <div className="sm:col-span-2">
          <ImagePicker
            kind="deal_image"
            label="Picture for the home page block (optional)"
            hint="Best at 1080 × 1080. Shown on the Promotions block of the home page, which is square on computers and wider on phones and tablets, so keep the subject and any words in the middle. Leave it empty to use the banner picture."
            value={page.blockImage || undefined}
            onChange={(image) => set(image ? { blockImage: image } : { blockImage: "", blockPosition: undefined })}
            width={1440}
            height={1440}
            keepShape={1440}
            fit="cover"
            position={page.blockPosition}
            onPositionChange={(blockPosition) => set({ blockPosition })}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!dirty || pictures.isUploading} className={`${primaryButton} disabled:opacity-40`}>
          {pictures.isUploading ? `Uploading picture… ${Math.round(pictures.progress)}%` : "Save sale page"}
        </button>
        <p role="status" className="text-[15px] font-semibold text-cyan-ink">
          {note}
        </p>
      </div>
    </form>
  );
}

/* The admin Promotions page: sale page settings, then one tile per deal */
export default function PromotionsList() {
  const { data: deals, error } = useQuery(promotionsCollection.list());
  const pageQuery = useQuery(adminQueries.promotionsPage());
  const writes = useCollectionWrites(promotionsCollection.keys, adminPromotionsService);
  const failed = (error && !deals) || (pageQuery.error && !pageQuery.data);
  if (failed) return <QueryErrorNote error={error ?? pageQuery.error} />;
  if (!deals || !pageQuery.data) return <TileGridSkeleton label="Loading promotions" mediaRatio="1 / 1" before={<SalePageSkeleton />} />;

  /* each write says in a toast once it is saved, or why it wasn't; the switch offers Undo */
  const setLive = (d: PromoDeal, on: boolean) =>
    writes.toggle.mutate(
      { id: d.id, patch: { active: on } },
      {
        onSuccess: () => notify.success(on ? "Live on the sale page" : "Hidden from the sale page", { description: d.name, undo: () => setLive(d, !on) }),
        onError: (err) => notify.error(err, { title: `Couldn’t ${on ? "show" : "hide"} ${d.name}`, retry: () => setLive(d, on) }),
      },
    );
  const saveOrder = (ids: string[]) =>
    writes.reorder.mutate(ids, {
      onSuccess: () => notify.success("Order saved", { description: "The sale page shows the deals in this order.", action: viewSale }),
      onError: (err) => notify.error(err, { title: "Couldn’t save the order", retry: () => saveOrder(ids) }),
    });
  /* no Undo: the server deletes the deal's picture from storage with it */
  const remove = (d: PromoDeal) =>
    writes.remove.mutate(d.id, {
      onSuccess: () => notify.success("Deal deleted", { description: d.name }),
      onError: (err) => notify.error(err, { title: `Couldn’t delete ${d.name}`, retry: () => remove(d) }),
    });
  const live = deals.filter((d) => d.active).length;

  return (
    <>
      <PageHeader
        title="Promotions"
        description="Promo prices for the sale page and the “on sale” row on the home page. Select a deal to see and edit it."
        actions={
          <>
            <Link href="/sale" target="_blank" className={`${textLink} self-center`}>
              View the sale page
            </Link>
            <AddButton href="/admin/promotions/new" label="Add a deal" />
          </>
        }
      />

      <SalePageSettings initial={pageQuery.data} />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold">Promotions</h2>
          <p className="mt-1 text-[15px] text-graphite">
            {pluralise(deals.length, "deal")}, {live} live.
          </p>
        </div>
        <AddButton href="/admin/promotions/new" label="Add a deal" variant="secondary" />
      </div>

      <TileGrid
        items={deals}
        noun="deal"
        mediaRatio="1 / 1"
        getKey={(d) => d.id}
        href={(d) => `/admin/promotions/${d.id}`}
        render={(d) => {
          const label = dealLabel(d);
          return {
            media: d.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
              <img src={d.image} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-cyan p-[8%]">
                <ProductArt kind={d.art} color={d.color} />
              </div>
            ),
            title: d.name,
            lines: [
              <span key="p">
                {d.was !== undefined && d.was > d.now && <s className="mr-1.5 text-[#c8102e]">{formatCedi(d.was)}</s>}
                <span className="font-semibold text-ink">{formatCedi(d.now)}</span>
              </span>,
              d.unit,
            ],
            badge: label ? { label, tone: "orange" } : undefined,
            dimmed: !d.active,
          };
        }}
        toggle={{
          label: "Live",
          checked: (d) => d.active,
          onChange: setLive,
        }}
        onMove={(from, to) => saveOrder(move(deals, from, to).map((x) => x.id))}
        onDelete={remove}
        addTiles={[{ label: "Add a deal", href: "/admin/promotions/new" }]}
      />
    </>
  );
}
