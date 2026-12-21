"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import type { PromoDeal } from "@/types/site";
import { adminError, adminInput, adminLabel, adminPanel } from "@/utils/adminUi";
import { dealLabel } from "@/utils/siteContent";
import { textLink } from "@/utils/ui";
import { AddedNote, ItemMissing, ItemPage, saveList, upsert, useSiteList } from "../collection/ItemPage";
import ImagePicker from "../ImagePicker";
import { EditorSkeleton } from "../SaveBar";
import Switch from "../Switch";

const BACK = { href: "/admin/promotions", label: "All promotions" };

const blankDeal = (): PromoDeal => ({
  id: `deal-${Date.now()}`,
  name: "",
  href: "/shop",
  art: "deals",
  now: 0,
  unit: "",
  active: true,
});

/* money field: empty stays undefined so "no normal price" is possible */
const toNumber = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v)));

function DealForm({ initial, isNew, all }: { initial: PromoDeal; isNew: boolean; all: PromoDeal[] }) {
  const id = useId();
  const router = useRouter();
  const [deal, setDeal] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(deal) !== JSON.stringify(saved);

  const set = (patch: Partial<PromoDeal>) => {
    setDeal((d) => ({ ...d, ...patch }));
    setMessage(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!deal.name.trim()) next.name = "Enter the product name.";
    if (!(deal.now > 0)) next.now = "Enter the promo price.";
    else if (deal.was !== undefined && deal.was <= deal.now) next.was = "The normal price should be higher than the promo price.";
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const failed = saveList("promos", upsert(all, deal));
    if (failed) return setMessage(failed);
    if (isNew) return router.replace(`/admin/promotions/${deal.id}?added=1`);
    setSaved(deal);
    setMessage("Saved. The sale page and the home page show this deal now.");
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
      message={message}
      onSubmit={onSubmit}
      onDiscard={() => {
        if (isNew) return router.push(BACK.href);
        setDeal(saved);
        setErrors({});
        setMessage(null);
      }}
      onDelete={
        isNew
          ? undefined
          : () => {
              const failed = saveList("promos", all.filter((d) => d.id !== deal.id));
              if (failed) return setMessage(failed);
              router.push(BACK.href);
            }
      }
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
              <input id={`${id}-name`} value={deal.name} onChange={(e) => set({ name: e.target.value })} aria-invalid={!!errors.name || undefined} className={adminInput} />
              {errors.name && <p className={adminError}>{errors.name}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-href`} className={adminLabel}>
                Links to
              </label>
              <input id={`${id}-href`} value={deal.href} onChange={(e) => set({ href: e.target.value })} placeholder="/shop/business-cards/cards?type=matte" className={adminInput} />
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
                What the price buys
              </label>
              <input id={`${id}-unit`} value={deal.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="100 cards, classic matte" className={adminInput} />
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
            <label className="flex items-center gap-3 text-[15px] font-semibold sm:col-span-2">
              <Switch checked={deal.active} onChange={(active) => set({ active })} label="Live on the site" />
              Live on the site
            </label>
          </div>
        </section>

        <section aria-label="Picture" className={`${adminPanel} p-5`}>
          <ImagePicker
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
export default function DealEditor({ dealId, added }: { dealId?: string; added?: boolean }) {
  const all = useSiteList("promos");
  if (!all) return <EditorSkeleton />;
  if (!dealId) return <DealForm initial={blankDeal()} isNew all={all} />;
  const deal = all.find((d) => d.id === dealId);
  if (!deal) return <ItemMissing back={BACK} noun="deal" />;
  return (
    <>
      <AddedNote show={added} noun="deal" />
      <DealForm key={deal.id} initial={deal} isNew={false} all={all} />
    </>
  );
}
