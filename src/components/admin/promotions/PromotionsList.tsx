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
import { AddButton, TileGrid } from "../collection/AdminTiles";
import { QueryErrorNote } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import SalePageSkeleton from "@/components/skeleton/admin/SalePageSkeleton";
import TileGridSkeleton from "@/components/skeleton/admin/TileGridSkeleton";

const viewSale = { label: "View sale page", onClick: () => window.open("/sale", "_blank", "noopener") };

/* Title, introduction, end date and banner picture of the /sale page, saved on their own */
function SalePageSettings({ initial }: SalePageSettingsProps) {
  const id = useId();
  const savePage = useSavePromoPage();
  const pictures = usePendingPictures("deal_image");
  const toastId = `${id}-save`;
  const [page, setPage] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const dirty = JSON.stringify(page) !== JSON.stringify(saved);
  const set = (patch: Partial<PromoPage>) => {
    setPage((p) => ({ ...p, ...patch }));
    setNote(null);
  };

  /* A banner picture chosen since the last save goes to storage first. Its address goes back into
     the form (and into `ready`, which "Try again" saves), so a failed save never uploads it twice. */
  const save = async (next: PromoPage) => {
    let ready = next;
    try {
      if (isPendingPicture(next.image)) {
        notify.loading("Uploading picture…", { id: toastId });
        ready = { ...ready, image: (await pictures.upload(next.image, "sale-banner")) ?? "" };
        const done = ready;
        setPage((p) => (p.image === next.image ? { ...p, image: done.image } : p));
      }
      const result = await savePage.mutateAsync(ready);
      setSaved(result);
      setPage(result);
      setNote("Sale page saved.");
      notify.success("Sale page saved", { id: toastId, description: result.title, action: viewSale });
    } catch (err) {
      const failed = saveFailure(err);
      /* only the title has its own error line; the rest goes in the note */
      setError(failed.fields.title ?? null);
      setNote(failed.fields.title ? null : failed.message);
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
          return setError("Give the sale page a title.");
        }
        setError(null);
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
            aria-invalid={!!error || undefined}
            className={adminInput}
          />
          {error && <p className={adminError}>{error}</p>}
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
            hint="Shown behind the title at the top of the promotions page and on the Promotions block of the home page. Wide works best; keep the subject on the right. Any size works:"
            value={page.image || undefined}
            onChange={(image) => set({ image: image ?? "" })}
            width={1920}
            height={720}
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
                {d.was !== undefined && d.was > d.now && <s className="mr-1.5">{formatCedi(d.was)}</s>}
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
