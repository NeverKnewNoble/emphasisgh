"use client";

import Link from "next/link";
import { useState } from "react";
import EmptyAdminCategories from "@/components/empty-state/admin/EmptyAdminCategories";
import ProductArt from "@/components/products/ProductArt";
import { useAdminPreview } from "@/hooks/useAdmin";
import type { AdminCategoriesViewProps, AdminCategory, CategoryRowProps } from "@/types/admin";
import { pluralise } from "@/utils/format";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import CategoryForm from "./CategoryForm";
import PageHeader from "./PageHeader";
import Switch from "./Switch";

const productTotal = (c: AdminCategory) => c.groups.reduce((s, g) => s + g.productCount, 0);

const moveButton = `grid size-8 place-items-center rounded-md ring-1 ring-line hover:ring-ink/30 disabled:opacity-30 ${focus}`;

function CategoryRow({ category: c, index, total, others, onMove, onChange, onRemove }: CategoryRowProps) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const count = productTotal(c);

  if (editing) {
    return (
      <li className="rounded-md bg-white p-5 ring-2 ring-cyan">
        <h2 className="mb-4 text-[18px] font-bold">Edit {c.name}</h2>
        <CategoryForm
          category={c}
          others={others}
          onSave={(changed) => {
            onChange(changed);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="rounded-md bg-white ring-1 ring-line">
      <div className="flex flex-wrap items-start gap-4 p-4 sm:flex-nowrap sm:p-5">
        <div className="flex flex-col gap-1">
          <button type="button" disabled={index === 0} onClick={() => onMove(index, index - 1)} className={moveButton}>
            <span className="sr-only">Move {c.name} up</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>
          <button type="button" disabled={index === total - 1} onClick={() => onMove(index, index + 1)} className={moveButton}>
            <span className="sr-only">Move {c.name} down</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        <div aria-hidden className={`size-18 shrink-0 overflow-hidden rounded-md ${c.image ? "" : `p-2 ${c.tone}`}`}>
          {c.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- uploaded picture, not stored yet
            <img src={c.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <ProductArt kind={c.art} color={c.color} />
          )}
        </div>

        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-[18px] font-bold">{c.name}</h2>
          <p className="text-[14px] text-graphite">
            /shop/{c.slug}, {pluralise(count, "product")}
          </p>
          {c.intro && <p className="mt-1.5 line-clamp-2 max-w-[70ch] text-[15px] text-ink/80">{c.intro}</p>}

          <h3 className="sr-only">Sections in {c.name}</h3>
          {c.groups.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {c.groups.map((g) => (
                <li key={g.slug} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-[14px]">
                  <span className="font-semibold">{g.name}</span>
                  <span className="text-graphite">{g.productCount}</span>
                </li>
              ))}
            </ul>
          ) : (
            <button type="button" onClick={() => setEditing(true)} className={`mt-3 text-[15px] ${textLink}`}>
              Add sections<span className="sr-only"> to {c.name}</span>
            </button>
          )}
        </div>

        <div className="flex w-full items-center justify-between gap-4 border-t border-line pt-4 sm:w-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0">
          <div className="flex items-center gap-2.5">
            <span className="text-[14px] font-semibold text-graphite">{c.visible ? "Shown" : "Hidden"}</span>
            <Switch checked={c.visible} onChange={(visible) => onChange({ ...c, visible })} label={`Show ${c.name} in the shop`} />
          </div>
          <div className="flex items-center gap-4 text-[15px]">
            <button type="button" onClick={() => setEditing(true)} className={`font-semibold ${textLink}`}>
              Edit<span className="sr-only"> {c.name}</span>
            </button>
            <Link href={`/shop/${c.slug}`} target="_blank" className={`rounded-sm font-semibold text-graphite hover:text-ink ${focus}`}>
              View<span className="sr-only"> {c.name} in the shop</span>
            </Link>
            {!confirm && (
              <button type="button" onClick={() => setConfirm(true)} className={`rounded-sm font-semibold text-graphite hover:text-[#c8102e] ${focus}`}>
                Delete<span className="sr-only"> {c.name}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {confirm && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c8102e]/30 bg-[#c8102e]/5 px-5 py-3 text-[15px]">
          <p>
            <span className="font-semibold">Delete {c.name}?</span>{" "}
            {count > 0 ? `Its ${pluralise(count, "product")} will be hidden until you move them to another category.` : "It has no products."}
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={() => onRemove(c.slug)} className={`rounded-full bg-[#c8102e] px-4 py-1.5 font-semibold text-white ${focus}`}>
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

export default function CategoriesView({ categories }: AdminCategoriesViewProps) {
  const preview = useAdminPreview();
  // TODO: save categories to the database; changes last for this visit only
  const [cats, setCats] = useState(categories);
  const [touched, setTouched] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const list = preview === "empty" && !touched ? [] : cats;
  const update = (next: AdminCategory[]) => {
    setCats(next);
    setTouched(true);
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="The sections of your shop. Their order here is the order in the shop's menu."
        actions={
          !adding && (
            <button type="button" onClick={() => setAdding(true)} className={primaryButton}>
              Add a category
            </button>
          )
        }
      />

      <p role="status" className="mb-5 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>

      {adding && (
        <div className="mb-6 rounded-md bg-white p-5 ring-2 ring-cyan">
          <h2 className="mb-4 text-[18px] font-bold">New category</h2>
          <CategoryForm
            others={list}
            onSave={(created) => {
              update([...list, created]);
              setMessage(`${created.name} added. It stays hidden in the shop until you switch it on.`);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {list.length === 0 ? (
        !adding && <EmptyAdminCategories onAdd={() => setAdding(true)} />
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map((c, i) => (
            <CategoryRow
              key={c.slug}
              category={c}
              index={i}
              total={list.length}
              others={list.filter((x) => x.slug !== c.slug)}
              onMove={(from, to) => {
                const next = [...list];
                const [moved] = next.splice(from, 1);
                next.splice(to, 0, moved);
                update(next);
                setMessage(`${moved.name} moved to position ${to + 1}.`);
              }}
              onChange={(changed) => update(list.map((x) => (x.slug === c.slug ? changed : x)))}
              onRemove={(slug) => {
                update(list.filter((x) => x.slug !== slug));
                setMessage(`${c.name} deleted.`);
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}
