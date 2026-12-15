"use client";

import Link from "next/link";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { EditorProps } from "@/types/admin";
import type { PromoDeal, PromoPage } from "@/types/site";
import { adminError, adminIconButton, adminInput, adminLabel, adminPanel, adminTextarea, move } from "@/utils/adminUi";
import { formatCedi } from "@/utils/format";
import { SITE_DEFAULTS, dealLabel, resetSiteContent, saveSiteContent } from "@/utils/siteContent";
import { textLink } from "@/utils/ui";
import ImagePicker from "./ImagePicker";
import PageHeader from "./PageHeader";
import SaveBar, { EditorSkeleton } from "./SaveBar";
import Switch from "./Switch";

interface Draft {
  page: PromoPage;
  deals: PromoDeal[];
}

let key = 0;
const blankDeal = (): PromoDeal => ({
  id: `deal-${Date.now()}-${key++}`,
  name: "",
  href: "/shop",
  art: "deals",
  now: 0,
  unit: "",
  active: true,
});

/* money field: empty stays undefined so "no normal price" is possible */
const toNumber = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v)));

function PromotionsForm({ initial }: EditorProps<Draft>) {
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  const setPage = (patch: Partial<PromoPage>) => {
    setDraft((d) => ({ ...d, page: { ...d.page, ...patch } }));
    setMessage(null);
  };
  const setDeal = (dealId: string, patch: Partial<PromoDeal>) => {
    setDraft((d) => ({ ...d, deals: d.deals.map((x) => (x.id === dealId ? { ...x, ...patch } : x)) }));
    setMessage(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!draft.page.title.trim()) next.title = "Give the sale page a title.";
    for (const d of draft.deals) {
      if (!d.name.trim()) next[`${d.id}-name`] = "Enter the product name.";
      if (!(d.now > 0)) next[`${d.id}-now`] = "Enter the promo price.";
      else if (d.was !== undefined && d.was <= d.now) next[`${d.id}-was`] = "The normal price should be higher than the promo price.";
    }
    setErrors(next);
    if (Object.keys(next).length) return setMessage("Fix the highlighted fields, then save.");
    try {
      saveSiteContent({ promoPage: draft.page, promos: draft.deals });
      setMessage("Saved. The sale page and the home page show these prices now.");
    } catch {
      setMessage("Couldn't save: the pictures may be too large for this browser. Try fewer or smaller pictures.");
    }
  };

  const live = draft.deals.filter((d) => d.active).length;

  return (
    <form noValidate onSubmit={onSubmit}>
      <PageHeader
        title="Promotions"
        description="Promo prices for the sale page and the “on sale” row on the home page."
        actions={
          <Link href="/sale" target="_blank" className={textLink}>
            View the sale page
          </Link>
        }
      />

      <section aria-labelledby={`${id}-page`} className={`${adminPanel} p-5`}>
        <h2 id={`${id}-page`} className="text-[17px] font-bold">
          Sale page
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <label htmlFor={`${id}-title`} className={adminLabel}>
              Title
            </label>
            <input
              id={`${id}-title`}
              value={draft.page.title}
              onChange={(e) => setPage({ title: e.target.value })}
              placeholder="Cyber Week deals"
              aria-invalid={!!errors.title || undefined}
              className={adminInput}
            />
            {errors.title && <p className={adminError}>{errors.title}</p>}
          </div>
          <div>
            <label htmlFor={`${id}-ends`} className={adminLabel}>
              Ends on <span className="font-normal text-graphite">(optional)</span>
            </label>
            <input id={`${id}-ends`} type="date" value={draft.page.endsOn} onChange={(e) => setPage({ endsOn: e.target.value })} className={adminInput} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-intro`} className={adminLabel}>
              Introduction
            </label>
            <textarea id={`${id}-intro`} rows={2} value={draft.page.intro} onChange={(e) => setPage({ intro: e.target.value })} className={adminTextarea} />
          </div>
        </div>
      </section>

      <h2 className="mt-8 mb-1 text-[19px] font-bold">Deals</h2>
      <p className="mb-4 text-[15px] text-graphite">
        {draft.deals.length} deals, {live} live. The discount is worked out from the two prices; use “Offer line” for deals like “Buy 10, get 2 free”.
      </p>

      <ol className="flex flex-col gap-4">
        {draft.deals.map((d, i) => {
          const f = `${id}-${d.id}`;
          const label = dealLabel(d);
          return (
            <li key={d.id} className={`${adminPanel} overflow-hidden ${d.active ? "" : "opacity-70"}`}>
              <div className="flex flex-wrap items-center gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
                <span className="min-w-0 flex-1 truncate text-[16px] font-semibold max-sm:basis-[calc(100%-2.5rem)]">
                  {d.name || "New deal"}
                  {d.now > 0 && (
                    <span className="ml-2 font-normal text-graphite">
                      {d.was ? <s>{formatCedi(d.was)}</s> : null} {formatCedi(d.now)}
                    </span>
                  )}
                  {label && <span className="ml-2 rounded-full bg-orange px-2 py-0.5 text-[13px] font-bold text-white">{label}</span>}
                </span>
                <label className="flex items-center gap-2 text-[15px] text-graphite">
                  Live
                  <Switch checked={d.active} onChange={(on) => setDeal(d.id, { active: on })} label={`Show ${d.name || "deal"} on the site`} />
                </label>
                <div className="flex">
                  <button type="button" className={adminIconButton} disabled={i === 0} onClick={() => setDraft((x) => ({ ...x, deals: move(x.deals, i, i - 1) }))} aria-label="Move up">
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 15 6-6 6 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={adminIconButton}
                    disabled={i === draft.deals.length - 1}
                    onClick={() => setDraft((x) => ({ ...x, deals: move(x.deals, i, i + 1) }))}
                    aria-label="Move down"
                  >
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className={adminIconButton}
                    onClick={() => setDraft((x) => ({ ...x, deals: x.deals.filter((y) => y.id !== d.id) }))}
                    aria-label={`Delete ${d.name || "deal"}`}
                  >
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
                <div className="grid content-start gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${f}-name`} className={adminLabel}>
                      Product
                    </label>
                    <input
                      id={`${f}-name`}
                      value={d.name}
                      onChange={(e) => setDeal(d.id, { name: e.target.value })}
                      aria-invalid={!!errors[`${d.id}-name`] || undefined}
                      className={adminInput}
                    />
                    {errors[`${d.id}-name`] && <p className={adminError}>{errors[`${d.id}-name`]}</p>}
                  </div>
                  <div>
                    <label htmlFor={`${f}-href`} className={adminLabel}>
                      Links to
                    </label>
                    <input id={`${f}-href`} value={d.href} onChange={(e) => setDeal(d.id, { href: e.target.value })} placeholder="/shop/business-cards/cards?type=matte" className={adminInput} />
                  </div>
                  <div>
                    <label htmlFor={`${f}-was`} className={adminLabel}>
                      Normal price (GH₵) <span className="font-normal text-graphite">(optional)</span>
                    </label>
                    <input
                      id={`${f}-was`}
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={d.was ?? ""}
                      onChange={(e) => setDeal(d.id, { was: toNumber(e.target.value) })}
                      aria-invalid={!!errors[`${d.id}-was`] || undefined}
                      className={adminInput}
                    />
                    {errors[`${d.id}-was`] && <p className={adminError}>{errors[`${d.id}-was`]}</p>}
                  </div>
                  <div>
                    <label htmlFor={`${f}-now`} className={adminLabel}>
                      Promo price (GH₵)
                    </label>
                    <input
                      id={`${f}-now`}
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={d.now || ""}
                      onChange={(e) => setDeal(d.id, { now: toNumber(e.target.value) ?? 0 })}
                      aria-invalid={!!errors[`${d.id}-now`] || undefined}
                      className={adminInput}
                    />
                    {errors[`${d.id}-now`] && <p className={adminError}>{errors[`${d.id}-now`]}</p>}
                  </div>
                  <div>
                    <label htmlFor={`${f}-unit`} className={adminLabel}>
                      What the price buys
                    </label>
                    <input id={`${f}-unit`} value={d.unit} onChange={(e) => setDeal(d.id, { unit: e.target.value })} placeholder="100 cards, classic matte" className={adminInput} />
                  </div>
                  <div>
                    <label htmlFor={`${f}-offer`} className={adminLabel}>
                      Offer line <span className="font-normal text-graphite">(optional)</span>
                    </label>
                    <input
                      id={`${f}-offer`}
                      value={d.offer ?? ""}
                      onChange={(e) => setDeal(d.id, { offer: e.target.value || undefined })}
                      placeholder={dealLabel({ ...d, offer: undefined }) || "Buy 10, get 2 free"}
                      className={adminInput}
                    />
                  </div>
                </div>
                <ImagePicker
                  label="Picture"
                  hint="Any size works:"
                  value={d.image}
                  onChange={(image) => setDeal(d.id, { image })}
                  width={800}
                  height={800}
                  defaultFit="contain"
                  placeholder={
                    <div className="h-full w-full bg-cyan p-2">
                      <ProductArt kind={d.art} color={d.color} />
                    </div>
                  }
                />
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => {
          setDraft((x) => ({ ...x, deals: [...x.deals, blankDeal()] }));
          setMessage(null);
        }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-line py-4 text-[16px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink"
      >
        <span aria-hidden className="text-[21px] leading-none">+</span>
        Add a deal
      </button>

      <SaveBar
        dirty={dirty}
        message={message}
        onDiscard={() => {
          setDraft(initial);
          setErrors({});
          setMessage(null);
        }}
        onReset={() => {
          resetSiteContent("promos");
          resetSiteContent("promoPage");
          setDraft({ page: SITE_DEFAULTS.promoPage, deals: SITE_DEFAULTS.promos });
          setErrors({});
          setMessage("The original deals are back.");
        }}
      />
    </form>
  );
}

export default function PromotionsEditor() {
  const content = useLoadedSiteContent();
  if (!content) return <EditorSkeleton />;
  return <PromotionsForm initial={{ page: content.promoPage, deals: content.promos }} />;
}
