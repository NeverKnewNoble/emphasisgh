"use client";

import Link from "next/link";
import { useId, useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { PromoDeal, PromoPage } from "@/types/site";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea, move } from "@/utils/adminUi";
import { formatCedi, pluralise } from "@/utils/format";
import { SITE_DEFAULTS, dealLabel, saveSiteContent } from "@/utils/siteContent";
import { primaryButton, textLink } from "@/utils/ui";
import { AddButton, TileGrid } from "../collection/AdminTiles";
import { saveList } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import { EditorSkeleton } from "../SaveBar";

/* Title, introduction and end date of the /sale page, saved on their own */
function SalePageSettings({ initial }: { initial: PromoPage }) {
  const id = useId();
  const [page, setPage] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const dirty = JSON.stringify(page) !== JSON.stringify(saved);
  const set = (patch: Partial<PromoPage>) => {
    setPage((p) => ({ ...p, ...patch }));
    setNote(null);
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!page.title.trim()) return setError("Give the sale page a title.");
        setError(null);
        saveSiteContent({ promoPage: page });
        setSaved(page);
        setNote("Sale page saved.");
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
          <input id={`${id}-title`} value={page.title} onChange={(e) => set({ title: e.target.value })} placeholder="Deals" aria-invalid={!!error || undefined} className={adminInput} />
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
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!dirty} className={`${primaryButton} disabled:opacity-40`}>
          Save sale page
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
  const content = useLoadedSiteContent();
  const [message, setMessage] = useState<string | null>(null);
  if (!content) return <EditorSkeleton />;
  const deals = content.promos ?? SITE_DEFAULTS.promos;
  const save = (next: PromoDeal[], note: string) => setMessage(saveList("promos", next) ?? note);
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

      <SalePageSettings initial={content.promoPage ?? SITE_DEFAULTS.promoPage} />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold">Deals</h2>
          <p className="mt-1 text-[15px] text-graphite">
            {pluralise(deals.length, "deal")}, {live} live.
          </p>
        </div>
        <AddButton href="/admin/promotions/new" label="Add a deal" variant="secondary" />
      </div>
      <p role="status" className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>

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
          onChange: (d, on) => save(deals.map((x) => (x.id === d.id ? { ...x, active: on } : x)), `${d.name} is ${on ? "live" : "hidden"}.`),
        }}
        onMove={(from, to) => save(move(deals, from, to), "Order saved.")}
        onDelete={(d) => save(deals.filter((x) => x.id !== d.id), `${d.name} deleted.`)}
        addTiles={[{ label: "Add a deal", href: "/admin/promotions/new" }]}
      />
    </>
  );
}
