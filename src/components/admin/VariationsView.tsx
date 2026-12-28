"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import EmptyAdminVariations from "@/components/empty-state/admin/EmptyAdminVariations";
import { useVariationMutations } from "@/hooks/useAdminCatalog";
import { adminQueries } from "@/queries/admin";
import { errorManager, isApiError } from "@/services";
import { notify } from "@/utils/toast";
import type { ChoicePreviewProps, VariationCardProps, VariationSet } from "@/types/admin";
import type { OptionChoice, OptionDisplay } from "@/types/product";
import { toVariationInput } from "@/utils/adminVariations";
import { isLight } from "@/utils/color";
import { priceText } from "@/utils/pricing";
import { pluralise, slugify } from "@/utils/format";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import { AdminLoadError } from "./AdminLoadState";
import VariationsSkeleton from "@/components/skeleton/admin/VariationsSkeleton";
import PageHeader from "./PageHeader";
import Switch from "./Switch";

const input =
  "h-10 w-full rounded-md border border-line bg-white px-3 text-[15px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

const DISPLAY_LABELS: Record<OptionDisplay, string> = {
  swatch: "Colour swatches",
  pill: "Buttons",
  card: "Cards with a description",
  shape: "Shapes with their outline",
  material: "Materials with a sample picture",
  select: "Dropdown list (for long lists like sizes)",
};

const recommendedTag = <span className="ml-1.5 rounded-full bg-cyan/15 px-1.5 py-0.5 text-[12px] font-semibold text-cyan-ink">Recommended</span>;

function ChoicePreview({ choice, display }: ChoicePreviewProps) {
  if (display === "swatch")
    return (
      <li className="inline-flex items-center gap-2 rounded-full bg-paper py-1 pr-3 pl-1 text-[14px]">
        <span aria-hidden className={`size-6 rounded-full ${isLight(choice.hex ?? "#fff") ? "ring-1 ring-line" : ""}`} style={{ background: choice.hex }} />
        {choice.label}
        {priceText(choice.priceDelta) && <span className="text-graphite">{priceText(choice.priceDelta)}</span>}
      </li>
    );
  return (
    <li className={`rounded-md px-3 py-1.5 text-[14px] ring-1 ring-line ${display === "card" ? "max-w-xs" : ""}`}>
      <span className="font-semibold">{choice.label}</span>
      {priceText(choice.priceDelta) && <span className="text-graphite"> {priceText(choice.priceDelta)}</span>}
      {choice.recommended && recommendedTag}
      {display === "card" && choice.detail && <span className="mt-0.5 block text-graphite">{choice.detail}</span>}
    </li>
  );
}

function VariationCard({ variation: v, isDraft, onSave, onRemove }: VariationCardProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const client = useQueryClient();
  const [editing, setEditing] = useState(v.choices.length === 0);
  const [draft, setDraft] = useState<VariationSet>(v);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /* the products using it, read when the delete question opens (GET /api/admin/variations/[id]) */
  const usage = useQuery({ ...adminQueries.variations.detail(v.id), enabled: confirm && !isDraft && v.productCount > 0 });
  const [blockedBy, setBlockedBy] = useState<string | null>(null);

  const open = () => {
    if (!isDraft) void client.prefetchQuery(adminQueries.variations.detail(v.id));
    setEditing(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const choices = draft.choices.filter((c) => c.label.trim()).map((c) => ({ ...c, id: c.id || slugify(c.label) }));
    if (!draft.name.trim() || choices.length === 0) {
      setProblem("Give the variation a name and at least one choice.");
      notify.warning("Variation not saved", { id: `${id}-save`, description: "Give it a name and at least one choice." });
      return;
    }
    setBusy(true);
    setProblem(null);
    /* the success toast comes from the page; problems are shown here */
    try {
      await onSave({ ...draft, name: draft.name.trim(), choices });
      setEditing(false);
    } catch (err) {
      notify.error(err, { id: `${id}-save`, title: "Variation not saved", retry: () => form.current?.requestSubmit() });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await onRemove(v.id);
    } catch (err) {
      /* 409 while products still use it: fields.products lists their codes, kept in the question; trying again won't help */
      const blocked = isApiError(err) && err.is("CONFLICT");
      if (blocked) {
        if (err.fields.products) setBlockedBy(err.fields.products);
        setProblem(errorManager.message(err));
      }
      notify.error(err, { id: `${id}-remove`, title: "Variation not deleted", ...(!blocked && { retry: () => void remove() }) });
      setBusy(false);
    }
  };

  const setChoice = (i: number, changes: Partial<OptionChoice>) =>
    setDraft((d) => ({ ...d, choices: d.choices.map((c, j) => (j === i ? { ...c, ...changes } : c)) }));

  return (
    <li className="rounded-md bg-white ring-1 ring-line">
      {editing ? (
        <form ref={form} className="p-5" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-name`} className="mb-1 block text-[14px] font-semibold">
                Name customers see
              </label>
              <input id={`${id}-name`} required value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-display`} className="mb-1 block text-[14px] font-semibold">
                Shown as
              </label>
              <select id={`${id}-display`} value={draft.display} onChange={(e) => setDraft((d) => ({ ...d, display: e.target.value as OptionDisplay }))} className={input}>
                {(Object.keys(DISPLAY_LABELS) as OptionDisplay[]).map((d) => (
                  <option key={d} value={d}>
                    {DISPLAY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Switch checked={!!draft.required} onChange={(required) => setDraft((d) => ({ ...d, required }))} label="Customer must choose" />
            <span className="text-[15px]">
              <span className="font-semibold">Customer must choose</span>
              <span className="text-graphite">. Nothing is picked for them, and they can&apos;t buy until they choose.</span>
            </span>
          </div>

          <h3 className="mt-5 text-[15px] font-semibold">Choices</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {draft.choices.map((c, i) => (
              <li key={i} className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_6.5rem_auto_auto]">
                <div className="flex gap-2">
                  {draft.display === "swatch" && (
                    <input
                      type="color"
                      aria-label={`Colour for ${c.label || `choice ${i + 1}`}`}
                      value={c.hex ?? "#ffffff"}
                      onChange={(e) => setChoice(i, { hex: e.target.value })}
                      className="h-10 w-11 shrink-0 cursor-pointer rounded-md border border-line bg-white p-1"
                    />
                  )}
                  <input aria-label={`Choice ${i + 1} name`} value={c.label} onChange={(e) => setChoice(i, { label: e.target.value })} placeholder="Name" className={input} />
                </div>
                <input
                  aria-label={`Choice ${i + 1} description`}
                  value={c.detail ?? ""}
                  onChange={(e) => setChoice(i, { detail: e.target.value || undefined })}
                  placeholder={draft.display === "card" ? "Short description" : "Description (optional)"}
                  className={`${input} col-span-4 row-start-2 sm:col-span-1 sm:row-start-auto`}
                />
                <div className="flex items-center">
                  <span aria-hidden className="flex h-10 items-center rounded-l-md border border-r-0 border-line bg-paper px-2 text-[14px] text-graphite">
                    +₵
                  </span>
                  <input
                    aria-label={`Extra price for choice ${i + 1}, per unit`}
                    inputMode="decimal"
                    value={c.priceDelta ?? ""}
                    onChange={(e) => setChoice(i, { priceDelta: Number(e.target.value.replace(/[^0-9.]/g, "")) || undefined })}
                    placeholder="0"
                    className={`${input} rounded-l-none`}
                  />
                </div>
                <label className="flex h-10 cursor-pointer items-center gap-1.5 text-[14px]">
                  <input
                    type="checkbox"
                    checked={!!c.recommended}
                    onChange={(e) => setChoice(i, { recommended: e.target.checked || undefined })}
                    className="size-4 accent-cyan-ink"
                  />
                  Recommended
                </label>
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, choices: d.choices.filter((_, j) => j !== i) }))}
                  className={`grid size-10 place-items-center rounded-md text-graphite hover:bg-paper hover:text-ink ${focus}`}
                >
                  <span aria-hidden>×</span>
                  <span className="sr-only">Remove choice {c.label || i + 1}</span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setDraft((d) => ({ ...d, choices: [...d.choices, { id: "", label: "", ...(d.display === "swatch" ? { hex: "#07aaf7" } : {}) }] }))}
            className={`mt-3 text-[15px] ${textLink}`}
          >
            Add a choice
          </button>
          <p className="mt-2 text-[14px] text-graphite">Extra price is added to each unit when the choice is picked. Leave it empty for no change.</p>

          {problem && !confirm && (
            <p role="alert" className="mt-3 text-[14px] font-semibold text-[#c8102e]">
              {problem}
            </p>
          )}
          <div className="mt-5 flex gap-3">
            <button type="submit" disabled={busy} className={`${primaryButton} px-5 py-2.5 text-[15px] disabled:opacity-50`}>
              {busy ? "Saving…" : "Save variation"}
            </button>
            {v.choices.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDraft(v);
                  setEditing(false);
                }}
                className={`${ghostButton} px-5 py-2.5 text-[15px]`}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-bold">{v.name}</h2>
              <p className="text-[14px] text-graphite">
                {DISPLAY_LABELS[v.display]}
                {v.required && ", customer must choose"}, used on {pluralise(v.productCount, "product")}
                {v.categories.length > 0 && ` in ${v.categories.join(", ")}`}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[15px]">
              <button type="button" onClick={open} className={`font-semibold ${textLink}`}>
                Edit<span className="sr-only"> {v.name}</span>
              </button>
              <button type="button" onClick={() => setConfirm(true)} className={`rounded-sm font-semibold text-graphite hover:text-[#c8102e] ${focus}`}>
                Delete<span className="sr-only"> {v.name}</span>
              </button>
            </div>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {v.choices.map((c) => (
              <ChoicePreview key={c.id + c.label} choice={c} display={v.display} />
            ))}
          </ul>
        </div>
      )}

      {confirm && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c8102e]/30 bg-[#c8102e]/5 px-5 py-3 text-[15px]">
          <p>
            <span className="font-semibold">Delete {v.name}?</span>{" "}
            {v.productCount > 0
              ? `It is used on ${usage.data ? usage.data.products.map((p) => p.name).join(", ") : pluralise(v.productCount, "product")}. Take it off ${v.productCount === 1 ? "that product" : "those products"} first.`
              : "No products use it."}
          </p>
          {problem && (
            <p className="w-full font-semibold text-[#c8102e]">
              {problem}
              {blockedBy && <span className="block font-normal text-ink/80">Products using it: {blockedBy.split(",").map((s) => s.trim()).join(", ")}</span>}
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={remove} className={`rounded-full bg-[#c8102e] px-4 py-1.5 font-semibold text-white disabled:opacity-50 ${focus}`}>
              Delete
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirm(false);
                setProblem(null);
                setBlockedBy(null);
              }}
              autoFocus
              className={`${ghostButton} px-4 py-1.5 text-[15px]`}
            >
              Keep it
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

/* GET /api/admin/variations; a new set stays in the page until it has choices and is saved (POST needs at least one) */
export default function VariationsView() {
  const { data, error, refetch } = useQuery(adminQueries.variations.list());
  const m = useVariationMutations();
  const [drafts, setDrafts] = useState<VariationSet[]>([]);
  const list = [...drafts, ...(data ?? [])];

  const add = () => {
    const blank: VariationSet = { id: `new-${Date.now()}`, name: "New variation", display: "pill", choices: [], productCount: 0, categories: [] };
    setDrafts((d) => [blank, ...d]);
    notify.info("New variation added at the top", { id: "variation-draft", description: "Give it a name and some choices, then save it." });
  };
  const isDraft = (vid: string) => drafts.some((d) => d.id === vid);

  return (
    <>
      <PageHeader
        title="Variations"
        description="Reusable choices like size, paper, finish and colour. Set them up once, then pick them on each product."
        actions={
          <button type="button" onClick={add} className={primaryButton}>
            Add a variation
          </button>
        }
      />

      {!data ? (
        error ? <AdminLoadError error={error} onRetry={() => refetch()} /> : <VariationsSkeleton />
      ) : list.length === 0 ? (
        <EmptyAdminVariations onAdd={add} />
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map((v) => (
            <VariationCard
              key={v.id}
              variation={v}
              isDraft={isDraft(v.id)}
              onSave={async (changed) => {
                if (isDraft(v.id)) {
                  const created = await m.create.mutateAsync(toVariationInput(changed));
                  setDrafts((d) => d.filter((x) => x.id !== v.id));
                  notify.success("Variation created", {
                    description: `${created.name}, ready to pick on any product.`,
                    action: { label: "Add another", onClick: add },
                  });
                } else {
                  const saved = await m.update.mutateAsync({ id: v.id, patch: toVariationInput(changed) });
                  notify.success("Changes saved", { description: saved.name });
                }
              }}
              onRemove={async (vid) => {
                /* an unsaved one is only dropped from the page: nothing to tell */
                if (isDraft(vid)) return setDrafts((d) => d.filter((x) => x.id !== vid));
                await m.remove.mutateAsync(vid);
                notify.success("Variation deleted", { description: v.name });
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}
