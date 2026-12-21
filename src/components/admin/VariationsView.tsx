"use client";

import { useId, useState } from "react";
import EmptyAdminVariations from "@/components/empty-state/admin/EmptyAdminVariations";
import { useAdminVariations } from "@/hooks/useAdmin";
import type { AdminVariationsViewProps, VariationCardProps, VariationSet } from "@/types/admin";
import type { OptionChoice, OptionDisplay } from "@/types/product";
import { saveAdminVariations } from "@/utils/adminVariations";
import { isLight } from "@/utils/color";
import { formatCedi, pluralise, slugify } from "@/utils/format";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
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

const priceText = (d?: number) => (d ? `+${formatCedi(d)}` : null);

const recommendedTag = <span className="ml-1.5 rounded-full bg-cyan/15 px-1.5 py-0.5 text-[12px] font-semibold text-cyan-ink">Recommended</span>;

function ChoicePreview({ choice, display }: { choice: OptionChoice; display: OptionDisplay }) {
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

function VariationCard({ variation: v, onChange, onRemove }: VariationCardProps) {
  const id = useId();
  const [editing, setEditing] = useState(v.choices.length === 0);
  const [draft, setDraft] = useState<VariationSet>(v);
  const [confirm, setConfirm] = useState(false);

  const setChoice = (i: number, changes: Partial<OptionChoice>) =>
    setDraft((d) => ({ ...d, choices: d.choices.map((c, j) => (j === i ? { ...c, ...changes } : c)) }));

  return (
    <li className="rounded-md bg-white ring-1 ring-line">
      {editing ? (
        <form
          className="p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const choices = draft.choices.filter((c) => c.label.trim()).map((c) => ({ ...c, id: c.id || slugify(c.label) }));
            if (!draft.name.trim() || choices.length === 0) return;
            onChange({ ...draft, name: draft.name.trim(), choices });
            setEditing(false);
          }}
        >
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

          <div className="mt-5 flex gap-3">
            <button type="submit" className={`${primaryButton} px-5 py-2.5 text-[15px]`}>
              Save variation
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
              <button type="button" onClick={() => setEditing(true)} className={`font-semibold ${textLink}`}>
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
            {v.productCount > 0 ? `It will be removed from ${pluralise(v.productCount, "product")}.` : "No products use it."}
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={() => onRemove(v.id)} className={`rounded-full bg-[#c8102e] px-4 py-1.5 font-semibold text-white ${focus}`}>
              Delete
            </button>
            <button type="button" onClick={() => setConfirm(false)} autoFocus className={`${ghostButton} px-4 py-1.5 text-[15px]`}>
              Keep it
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function VariationsView({ variations }: AdminVariationsViewProps) {
  // saved in this browser so the product editor can offer new variations too
  const sets = useAdminVariations(variations);
  const [message, setMessage] = useState<string | null>(null);
  const list = sets;

  const update = (next: VariationSet[]) => saveAdminVariations(next);
  const add = () => {
    const blank: VariationSet = { id: `new-${Date.now()}`, name: "New variation", display: "pill", choices: [], productCount: 0, categories: [] };
    update([blank, ...list]);
    setMessage("New variation added at the top. Give it a name and some choices.");
  };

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

      <p role="status" className="mb-5 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>

      {list.length === 0 ? (
        <EmptyAdminVariations onAdd={add} />
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map((v) => (
            <VariationCard
              key={v.id}
              variation={v}
              onChange={(changed) => {
                update(list.map((x) => (x.id === v.id ? changed : x)));
                setMessage(`${changed.name} saved.`);
              }}
              onRemove={(vid) => {
                update(list.filter((x) => x.id !== vid));
                setMessage(`${v.name} deleted.`);
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}
