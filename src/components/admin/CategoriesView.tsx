"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";
import EmptyAdminCategories from "@/components/empty-state/admin/EmptyAdminCategories";
import ProductArt from "@/components/products/ProductArt";
import { useCategoryMutations } from "@/hooks/useAdminCatalog";
import { adminQueries } from "@/queries/admin";
import type { CategoryRowProps } from "@/types/admin";
import { productTotal, toCategoryInput } from "@/utils/adminCategories";
import { pluralise } from "@/utils/format";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton, textLink } from "@/utils/ui";
import { AdminLoadError } from "./AdminLoadState";
import CategoriesSkeleton from "@/components/skeleton/admin/CategoriesSkeleton";
import CategoryForm from "./CategoryForm";
import PageHeader from "./PageHeader";
import CategoryMenuItems from "./ProductTypesPanel";
import Switch from "./Switch";

const moveButton = `grid size-8 place-items-center rounded-md ring-1 ring-line hover:ring-ink/30 disabled:opacity-30 ${focus}`;

function CategoryRow({ category: c, index, total, others, onMove, onSave, onToggle, onRemove }: CategoryRowProps) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [moveTo, setMoveTo] = useState("");
  const [removing, setRemoving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const count = productTotal(c);

  const remove = async () => {
    if (count > 0 && !moveTo) return setProblem("Choose a category to move its products to.");
    setRemoving(true);
    setProblem(null);
    try {
      await onRemove(c.slug, count > 0 ? moveTo : undefined);
    } catch (err) {
      notify.error(err, { title: "Category not deleted", retry: () => void remove() });
      setRemoving(false);
    }
  };

  if (editing) {
    return (
      <li className="rounded-md bg-white p-5 ring-2 ring-cyan">
        <h2 className="mb-4 text-[18px] font-bold">Edit {c.name}</h2>
        <CategoryForm
          category={c}
          others={others}
          onSave={async (changed, toastId) => {
            await onSave(changed, toastId);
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
          {c.groups.length > 0 && <CategoryMenuItems category={c} />}
        </div>

        <div className="flex w-full items-center justify-between gap-4 border-t border-line pt-4 sm:w-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0">
          <div className="flex items-center gap-2.5">
            <span className="text-[14px] font-semibold text-graphite">{c.visible ? "Shown" : "Hidden"}</span>
            <Switch checked={c.visible} onChange={onToggle} label={`Show ${c.name} in the shop`} />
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
            {count > 0 ? `Its ${pluralise(count, "product")} move to the category you choose.` : "It has no products."}
          </p>
          {count > 0 && (
            <span className="flex items-center gap-2">
              <label htmlFor={`${id}-move`} className="font-semibold">
                Move products to
              </label>
              <select
                id={`${id}-move`}
                value={moveTo}
                onChange={(e) => setMoveTo(e.target.value)}
                className="h-9 rounded-md border border-line bg-white px-2 text-[15px] outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
              >
                <option value="">Choose…</option>
                {others.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name}
                  </option>
                ))}
              </select>
            </span>
          )}
          {problem && <p className="w-full font-semibold text-[#c8102e]">{problem}</p>}
          <div className="flex gap-3">
            <button type="button" disabled={removing} onClick={remove} className={`rounded-full bg-[#c8102e] px-4 py-1.5 font-semibold text-white disabled:opacity-50 ${focus}`}>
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

/* GET /api/admin/categories in menu order; every change saves straight away */
export default function CategoriesView() {
  const { data, error, refetch } = useQuery(adminQueries.categories());
  const m = useCategoryMutations();
  const [adding, setAdding] = useState(false);

  const list = data ?? [];

  /* both change the list at once and put it back if the save fails */
  const move = (from: number, to: number) => {
    const name = list[from]?.name;
    m.reorder.mutate(
      { from, to },
      {
        onSuccess: () =>
          notify.success("Order saved", { id: "category-order", description: `${name} is now number ${to + 1} in the menu.`, undo: () => move(to, from) }),
        onError: (err) => notify.error(err, { id: "category-order", title: "Order not saved", retry: () => move(from, to) }),
      },
    );
  };
  const setVisible = (slug: string, name: string, visible: boolean) =>
    m.setVisible.mutate(
      { slug, visible },
      {
        onSuccess: () =>
          notify.success(visible ? "Showing in the shop" : "Hidden from the shop", {
            id: `category-visible-${slug}`,
            description: name,
            undo: () => setVisible(slug, name, !visible),
          }),
        onError: (err) => notify.error(err, { id: `category-visible-${slug}`, title: "Couldn’t change whether it shows", retry: () => setVisible(slug, name, visible) }),
      },
    );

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

      {adding && (
        <div className="mb-6 rounded-md bg-white p-5 ring-2 ring-cyan">
          <h2 className="mb-4 text-[18px] font-bold">New category</h2>
          <CategoryForm
            others={list}
            onSave={async (draft, toastId) => {
              const created = await m.create.mutateAsync(toCategoryInput(draft, true));
              notify.success("Category created", {
                id: toastId,
                description: `${created.name} stays hidden in the shop until you switch it on.`,
                action: { label: "Add another", onClick: () => setAdding(true) },
              });
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {!data ? (
        error ? <AdminLoadError error={error} onRetry={() => refetch()} /> : <CategoriesSkeleton />
      ) : list.length === 0 ? (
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
              onMove={move}
              onSave={async (changed, toastId) => {
                const saved = await m.update.mutateAsync({ slug: c.slug, patch: toCategoryInput(changed, false) });
                notify.success("Changes saved", { id: toastId, description: saved.name });
              }}
              onToggle={(visible) => setVisible(c.slug, c.name, visible)}
              onRemove={async (slug, moveProductsTo) => {
                await m.remove.mutateAsync({ slug, moveProductsTo });
                /* a delete can't be put back, so no undo */
                const target = list.find((x) => x.slug === moveProductsTo)?.name;
                notify.success("Category deleted", { description: target ? `${c.name}. Its products are now in ${target}.` : c.name });
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}
