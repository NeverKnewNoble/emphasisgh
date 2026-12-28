"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import EmptyAdminProducts from "@/components/empty-state/admin/EmptyAdminProducts";
import NoResults from "@/components/empty-state/admin/NoResults";
import ProductArt from "@/components/products/ProductArt";
import { useProductMutations } from "@/hooks/useAdminCatalog";
import { adminQueries } from "@/queries/admin";
import type { ProductBulkAction, ProductDeleteButtonProps, PublishState } from "@/types/admin";
import { formatDay } from "@/utils/adminOrders";
import { formatCedi, pluralise } from "@/utils/format";
import { notify } from "@/utils/toast";
import { focus, ghostButton, primaryButton } from "@/utils/ui";
import { AdminLoadError } from "./AdminLoadState";
import ProductsTableSkeleton from "@/components/skeleton/admin/ProductsTableSkeleton";
import PageHeader from "./PageHeader";
import Switch from "./Switch";

const fieldClass =
  "h-11 rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

/* Delete asks inline instead of a browser dialog */
function DeleteButton({ product, onDelete }: ProductDeleteButtonProps) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={`rounded-sm text-[15px] font-semibold text-graphite hover:text-[#c8102e] ${focus}`}>
        Delete<span className="sr-only"> {product.name}</span>
      </button>
    );
  return (
    <span className="inline-flex items-center gap-2 text-[15px]">
      <span className="text-graphite">Delete?</span>
      <button type="button" onClick={() => onDelete(product.id)} className={`rounded-sm font-semibold text-[#c8102e] hover:underline ${focus}`}>
        Yes<span className="sr-only">, delete {product.name}</span>
      </button>
      <button type="button" onClick={() => setAsking(false)} autoFocus className={`rounded-sm font-semibold hover:underline ${focus}`}>
        No
      </button>
    </span>
  );
}

/* Every product (GET /api/admin/products, up to 200) filtered in the page, so the counts stay right;
   the category filter lists GET /api/admin/categories */
const LIST_FILTER = { limit: 200 };

const BULK_LABELS: Record<ProductBulkAction, string> = { publish: "Put live", unpublish: "Make draft", delete: "Delete" };

export default function ProductsView() {
  const products = useQuery(adminQueries.products.list(LIST_FILTER));
  const categoryList = useQuery(adminQueries.categories());
  const { setStatus: saveStatus, remove: removeProduct, bulk } = useProductMutations();
  const [state, setState] = useState<PublishState | "all">("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [askBulkDelete, setAskBulkDelete] = useState(false);

  const header = (
    <PageHeader
      title="Products"
      description="Add and edit products, set prices and choose which ones customers can see."
      actions={
        <Link href="/admin/products/new" className={primaryButton}>
          Add a product
        </Link>
      }
    />
  );
  if (!products.data)
    return (
      <>
        {header}
        {products.error ? <AdminLoadError error={products.error} onRetry={() => products.refetch()} /> : <ProductsTableSkeleton />}
      </>
    );

  const list = products.data.data;
  const categories = categoryList.data ?? [];
  const q = query.trim().toLowerCase();
  const shown = list.filter(
    (p) =>
      (state === "all" || p.status === state) &&
      (category === "all" || p.categorySlug === category) &&
      (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)),
  );

  /* the switch flips at once (optimistic in the list cache) and flips back if the save fails */
  const setStatus = (id: string, status: PublishState) => {
    const p = list.find((x) => x.id === id);
    const was = p?.status ?? (status === "published" ? "draft" : "published");
    saveStatus.mutate(
      { code: id, status },
      {
        onSuccess: () =>
          notify.success(status === "published" ? "Showing in the shop" : "Hidden from the shop", {
            id: `product-status-${id}`,
            description: status === "published" ? p?.name : `${p?.name} is now a draft.`,
            undo: () => setStatus(id, was),
          }),
        onError: (err) => notify.error(err, { id: `product-status-${id}`, title: "Couldn’t change whether it shows", retry: () => setStatus(id, status) }),
      },
    );
  };
  const remove = (id: string) => {
    const p = list.find((x) => x.id === id);
    /* a delete can't be put back, so no undo */
    removeProduct.mutate(id, {
      onSuccess: () => {
        setSelected((s) => s.filter((x) => x !== id));
        notify.success("Product deleted", { description: p?.name });
      },
      onError: (err) => notify.error(err, { title: "Product not deleted", retry: () => remove(id) }),
    });
  };
  const runBulk = (action: ProductBulkAction, codes = selected) => {
    setAskBulkDelete(false);
    /* the ones that really change, so undo only puts those back */
    const target: PublishState = action === "publish" ? "published" : "draft";
    const flipped = action === "delete" ? [] : codes.filter((c) => list.find((p) => p.id === c)?.status !== target);
    bulk.mutate(
      { action, codes },
      {
        onSuccess: ({ changed }) => {
          setSelected([]);
          if (action === "delete") return notify.success(changed === 1 ? "Product deleted" : "Products deleted", { description: `${pluralise(changed, "product")} deleted.` });
          notify.success(action === "publish" ? "Showing in the shop" : "Hidden from the shop", {
            description: `${pluralise(changed, "product")} ${action === "publish" ? "put live" : "made drafts"}.`,
            ...(flipped.length && { undo: () => runBulk(action === "publish" ? "unpublish" : "publish", flipped) }),
          });
        },
        onError: (err) => notify.error(err, { title: action === "delete" ? "Products not deleted" : "Products not changed", retry: () => runBulk(action, codes) }),
      },
    );
  };
  const toggle = (id: string, on: boolean) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));

  return (
    <>
      {header}

      {list.length === 0 ? (
        <EmptyAdminProducts />
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <div role="group" aria-label="Filter by visibility" className="flex rounded-md bg-white p-1 ring-1 ring-line">
              {(
                [
                  ["all", "All"],
                  ["published", "Live"],
                  ["draft", "Drafts"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={state === value}
                  onClick={() => setState(value)}
                  className={`rounded px-3.5 py-1.5 text-[15px] font-semibold ${focus} ${state === value ? "bg-ink text-white" : "text-ink/75 hover:text-ink"}`}
                >
                  {label} <span className={state === value ? "text-white/60" : "text-graphite"}>{value === "all" ? list.length : list.filter((p) => p.status === value).length}</span>
                </button>
              ))}
            </div>
            <div className="relative min-w-0 flex-1 basis-56">
              <label htmlFor="product-search" className="sr-only">
                Search products
              </label>
              <input
                id="product-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or product ID"
                className={`${fieldClass} w-full pl-10`}
              />
              <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-graphite" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </div>
            <label htmlFor="category-filter" className="sr-only">
              Category
            </label>
            <select id="category-filter" value={category} onChange={(e) => setCategory(e.target.value)} className={fieldClass}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {selected.length > 0 && (
            <div role="group" aria-label="Selected products" className="mt-4 flex flex-wrap items-center gap-3 rounded-md bg-white px-4 py-3 text-[15px] ring-1 ring-line">
              <span className="font-semibold">{pluralise(selected.length, "product")} selected</span>
              {askBulkDelete ? (
                <>
                  <span className="text-graphite">Delete them?</span>
                  <button type="button" disabled={bulk.isPending} onClick={() => runBulk("delete")} className={`rounded-sm font-semibold text-[#c8102e] hover:underline ${focus}`}>
                    Yes, delete
                  </button>
                  <button type="button" onClick={() => setAskBulkDelete(false)} autoFocus className={`rounded-sm font-semibold hover:underline ${focus}`}>
                    No
                  </button>
                </>
              ) : (
                <>
                  {(["publish", "unpublish"] as const).map((a) => (
                    <button key={a} type="button" disabled={bulk.isPending} onClick={() => runBulk(a)} className={`${ghostButton} px-4 py-1.5 text-[15px] disabled:opacity-50`}>
                      {BULK_LABELS[a]}
                    </button>
                  ))}
                  <button type="button" disabled={bulk.isPending} onClick={() => setAskBulkDelete(true)} className={`rounded-sm font-semibold text-graphite hover:text-[#c8102e] ${focus}`}>
                    {BULK_LABELS.delete}
                  </button>
                  <button type="button" onClick={() => setSelected([])} className={`ml-auto rounded-sm font-semibold text-graphite hover:text-ink ${focus}`}>
                    Clear selection
                  </button>
                </>
              )}
            </div>
          )}
          <p className="mt-4 mb-3 text-[15px] text-graphite" aria-live="polite">
            Showing {pluralise(shown.length, "product")}
          </p>

          {shown.length === 0 ? (
            <NoResults
              what="products"
              onClear={() => {
                setState("all");
                setCategory("all");
                setQuery("");
              }}
            />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-md bg-white ring-1 ring-line">
              {shown.map((p) => (
                <li key={p.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5 md:grid-cols-[3.5rem_minmax(0,1.6fr)_minmax(0,1fr)_7rem_auto_auto]">
                  <label className="relative aspect-square cursor-pointer rounded-md bg-paper p-1">
                    <ProductArt kind={p.art} color={p.color} />
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={(e) => toggle(p.id, e.target.checked)}
                      aria-label={`Select ${p.name}`}
                      className="absolute top-0.5 left-0.5 size-4 accent-ink"
                    />
                  </label>
                  <div className="min-w-0">
                    <Link href={`/admin/products/${p.id}`} className={`block truncate text-[16px] font-semibold hover:underline hover:underline-offset-4 ${focus}`}>
                      {p.name}
                    </Link>
                    <p className="text-[14px] text-graphite">
                      {p.id}, edited {formatDay(`${p.updated}T12:00:00Z`)}
                    </p>
                  </div>
                  <p className="col-start-2 text-[15px] text-graphite md:col-start-auto">
                    {p.categoryName}
                    <span className="block text-[14px]">
                      {p.groupName}, {pluralise(p.variationIds.length, "variation")}
                    </span>
                  </p>
                  <p className="col-start-2 text-[15px] md:col-start-auto">
                    <span className="font-semibold">{formatCedi(p.price)}</span>
                    <span className="text-graphite"> / {p.unitLabel}</span>
                  </p>
                  <div className="col-start-2 flex items-center gap-2.5 md:col-start-auto">
                    <Switch checked={p.status === "published"} onChange={(on) => setStatus(p.id, on ? "published" : "draft")} label={`Show ${p.name} in the shop`} />
                    <span className={`w-12 text-[14px] font-semibold ${p.status === "published" ? "text-ink" : "text-graphite"}`}>{p.status === "published" ? "Live" : "Draft"}</span>
                  </div>
                  <div className="col-start-2 flex items-center gap-4 md:col-start-auto md:justify-end">
                    <Link href={`/admin/products/${p.id}`} className={`rounded-sm text-[15px] font-semibold text-cyan-ink hover:underline ${focus}`}>
                      Edit<span className="sr-only"> {p.name}</span>
                    </Link>
                    <DeleteButton product={p} onDelete={remove} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
