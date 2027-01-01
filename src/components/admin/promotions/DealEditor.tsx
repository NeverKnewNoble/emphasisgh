"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { usePendingPictures } from "@/hooks/usePendingPictures";
import { promotionsCollection } from "@/queries/admin";
import { adminPromotionsService } from "@/services";
import type { DealEditorProps, DealFormProps } from "@/types/admin";
import type { PromoDeal } from "@/types/site";
import { isNotFound, saveFailure, toDealInput } from "@/utils/adminContent";
import { adminError, adminInput, adminLabel, adminPanel } from "@/utils/adminUi";
import { toNumber } from "@/utils/format";
import { isPendingPicture } from "@/utils/pictures";
import { blankDeal, dealLabel } from "@/utils/siteContent";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import ItemNotFound from "@/components/empty-state/admin/ItemNotFound";
import { AddedNote, ItemPage, QueryErrorNote } from "../collection/ItemPage";
import ImagePicker from "../ImagePicker";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";
import Switch from "../Switch";

const BACK = { href: "/admin/promotions", label: "All promotions" };
const viewSale = { label: "View sale page", onClick: () => window.open("/sale", "_blank", "noopener") };

function DealForm({ initial, isNew }: DealFormProps) {
  const id = useId();
  const router = useRouter();
  const writes = useCollectionWrites(promotionsCollection.keys, adminPromotionsService);
  const pictures = usePendingPictures("deal_image");
  const toastId = `${id}-save`;
  const [deal, setDeal] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(deal) !== JSON.stringify(saved);

  const set = (patch: Partial<PromoDeal>) => {
    setDeal((d) => ({ ...d, ...patch }));
    setMessage(null);
  };

  /* A picture chosen since the last save goes to storage first. Its address goes back into the
     form (and into `ready`, which "Try again" saves), so a failed save never uploads it twice. */
  const save = async (draft: PromoDeal) => {
    let ready = draft;
    try {
      if (isPendingPicture(draft.image)) {
        notify.loading("Uploading picture…", { id: toastId });
        ready = { ...ready, image: await pictures.upload(draft.image, "deal") };
        const done = ready;
        setDeal((d) => (d.image === draft.image ? { ...d, image: done.image } : d));
      }
      const body = toDealInput(ready);
      const result = isNew ? await writes.create.mutateAsync(body) : await writes.update.mutateAsync({ id: ready.id, patch: body });
      notify.success(isNew ? "Deal created" : "Changes saved", {
        id: toastId,
        description: result.active ? result.name : `${result.name} is hidden from the sale page`,
        action: result.active ? viewSale : undefined,
      });
      if (isNew) return router.replace(`/admin/promotions/${result.id}?added=1`);
      setSaved(result);
      setDeal(result);
      setMessage("Saved. The sale page and the home page show this deal now.");
    } catch (err) {
      const failed = saveFailure(err);
      setErrors(failed.fields);
      setMessage(failed.message);
      const first = Object.keys(failed.fields)[0];
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      /* field errors stay next to their fields; the toast points at them */
      if (first) notify.error(err, { id: toastId, title: "Check the highlighted fields" });
      else notify.error(err, { id: toastId, title: isNew ? "Couldn’t create the deal" : "Couldn’t save your changes", retry: () => void save(ready) });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pictures.isUploading || writes.create.isPending || writes.update.isPending) return;
    const next: Record<string, string> = {};
    if (!deal.name.trim()) next.name = "Enter the product name.";
    if (!(deal.now > 0)) next.now = "Enter the promo price.";
    else if (deal.was !== undefined && deal.was <= deal.now) next.was = "The normal price should be higher than the promo price.";
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      notify.warning("Check the highlighted fields", { id: "admin-form-check" });
      return;
    }
    await save(deal);
  };

  /* no Undo: the server deletes the deal's picture from storage with it */
  const remove = () => {
    const gone = saved;
    writes.remove.mutate(gone.id, {
      onSuccess: () => {
        notify.success("Deal deleted", { description: gone.name });
        router.push(BACK.href);
      },
      onError: (err) => notify.error(err, { title: "Couldn’t delete the deal", retry: remove }),
    });
  };

  return (
    <ItemPage
      back={BACK}
      noun="deal"
      title={isNew ? "Add a deal" : saved.name || "Untitled deal"}
      actions={
        <Link href="/sale" target="_blank" className={textLink}>
          View the sale page
        </Link>
      }
      dirty={dirty}
      busy={pictures.isUploading ? `Uploading picture… ${Math.round(pictures.progress)}%` : null}
      message={message}
      onSubmit={onSubmit}
      onDiscard={() => {
        if (isNew) return router.push(BACK.href);
        setDeal(saved);
        setErrors({});
        setMessage(null);
      }}
      onDelete={isNew ? undefined : remove}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <section aria-labelledby={`${id}-details`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-details`} className="text-[17px] font-bold">
            Deal
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-name`} className={adminLabel}>
                Product
              </label>
              <input
                id={`${id}-name`}
                value={deal.name}
                onChange={(e) => set({ name: e.target.value })}
                aria-invalid={!!errors.name || undefined}
                className={adminInput}
              />
              {errors.name && <p className={adminError}>{errors.name}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-href`} className={adminLabel}>
                Links to
              </label>
              <input
                id={`${id}-href`}
                value={deal.href}
                onChange={(e) => set({ href: e.target.value })}
                placeholder="/shop/business-cards/cards?type=matte"
                aria-invalid={!!errors.href || undefined}
                className={adminInput}
              />
              {errors.href && <p className={adminError}>{errors.href}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-was`} className={adminLabel}>
                Normal price (GH₵) <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input
                id={`${id}-was`}
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={deal.was ?? ""}
                onChange={(e) => set({ was: toNumber(e.target.value) })}
                aria-invalid={!!errors.was || undefined}
                className={adminInput}
              />
              {errors.was && <p className={adminError}>{errors.was}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-now`} className={adminLabel}>
                Promo price (GH₵)
              </label>
              <input
                id={`${id}-now`}
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={deal.now || ""}
                onChange={(e) => set({ now: toNumber(e.target.value) ?? 0 })}
                aria-invalid={!!errors.now || undefined}
                className={adminInput}
              />
              {errors.now && <p className={adminError}>{errors.now}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-unit`} className={adminLabel}>
                Quantity or pack
              </label>
              <input
                id={`${id}-unit`}
                value={deal.unit}
                onChange={(e) => set({ unit: e.target.value })}
                placeholder="50 T-shirts"
                aria-invalid={!!errors.unit || undefined}
                aria-describedby={`${id}-unit-hint`}
                className={adminInput}
              />
              <p id={`${id}-unit-hint`} className="mt-1.5 text-[14px] text-graphite">
                Shown under the price, e.g. 50 T-shirts
              </p>
              {errors.unit && <p className={adminError}>{errors.unit}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-offer`} className={adminLabel}>
                Offer line <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input
                id={`${id}-offer`}
                value={deal.offer ?? ""}
                onChange={(e) => set({ offer: e.target.value || undefined })}
                placeholder={dealLabel({ ...deal, offer: undefined }) || "Buy 10, get 2 free"}
                className={adminInput}
              />
              <p className="mt-1.5 text-[14px] text-graphite">Leave empty to show the % off worked out from the two prices.</p>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-[15px] font-semibold sm:col-span-2">
              <Switch checked={deal.active} onChange={(active) => set({ active })} label="Live on the site" />
              Live on the site
            </label>
          </div>
        </section>

        <section aria-label="Picture" className={`${adminPanel} p-5`}>
          <ImagePicker
            kind="deal_image"
            label="Picture"
            hint="Any size works:"
            value={deal.image}
            onChange={(image) => set({ image })}
            width={800}
            height={800}
            defaultFit="contain"
            placeholder={
              <div className="h-full w-full bg-cyan p-2">
                <ProductArt kind={deal.art} color={deal.color} />
              </div>
            }
          />
        </section>
      </div>
    </ItemPage>
  );
}

/* The admin page of one deal; leave out dealId to add a new one */
export default function DealEditor({ dealId, added }: DealEditorProps) {
  const queryClient = useQueryClient();
  const detail = useQuery({ ...promotionsCollection.detail(dealId ?? "", queryClient), enabled: !!dealId });
  if (!dealId) return <DealForm initial={blankDeal()} isNew />;
  const deal = detail.data;
  if (!deal && detail.error && !isNotFound(detail.error)) return <QueryErrorNote error={detail.error} />;
  if (!deal && detail.isPending) return <ItemEditorSkeleton label="Loading deal" />;
  if (!deal) return <ItemNotFound back={BACK} title="This deal wasn't found" />;
  return (
    <>
      <AddedNote show={added} noun="deal" />
      <DealForm key={deal.id} initial={deal} isNew={false} />
    </>
  );
}
