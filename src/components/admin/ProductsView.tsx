"use client";

import Link from "next/link";
import { useState } from "react";
import EmptyAdminProducts from "@/components/empty-state/admin/EmptyAdminProducts";
import NoResults from "@/components/empty-state/admin/NoResults";
import ProductArt from "@/components/products/ProductArt";
import { useAdminPreview } from "@/hooks/useAdmin";
import type { AdminProduct, AdminProductsViewProps, PublishState } from "@/types/admin";
import { formatDay } from "@/utils/adminOrders";
import { formatCedi, pluralise } from "@/utils/format";
import { focus, primaryButton } from "@/utils/ui";
import PageHeader from "./PageHeader";
import Switch from "./Switch";

const fieldClass =
  "h-11 rounded-md border border-line bg-white px-3 text-[15px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

/* Delete asks inline instead of a browser dialog */
function DeleteButton({ product, onDelete }: { product: AdminProduct; onDelete: (id: string) => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" onClick={() => setAsking(true)} className={`rounded-sm text-[14px] font-semibold text-graphite hover:text-[#c8102e] ${focus}`}>
        Delete<span className="sr-only"> {product.name}</span>
      </button>
    );
  return (
    <span className="inline-flex items-center gap-2 text-[14px]">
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

export default function ProductsView({ products: initial, categories }: AdminProductsViewProps) {
  const preview = useAdminPreview();
  // TODO: publish, unpublish and delete through the database; changes last for this visit only
  const [products, setProducts] = useState(initial);
  const [state, setState] = useState<PublishState | "all">("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const list = preview === "empty" ? [] : products;
  const q = query.trim().toLowerCase();
  const shown = list.filter(
    (p) =>
      (state === "all" || p.status === state) &&
      (category === "all" || p.categorySlug === category) &&
      (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)),
  );

  const setStatus = (id: string, status: PublishState) => {
    setProducts((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));
    const p = products.find((x) => x.id === id);
    setMessage(`${p?.name} is now ${status === "published" ? "live in the shop" : "a draft, hidden from customers"}.`);
  };
  const remove = (id: string) => {
    const p = products.find((x) => x.id === id);
    setProducts((ps) => ps.filter((x) => x.id !== id));
    setMessage(`${p?.name} deleted.`);
  };

  return (
    <>
      <PageHeader
        title="Products"
        description="Add and edit products, set prices and choose which ones customers can see."
        actions={
          <Link href="/admin/products/new" className={primaryButton}>
            Add a product
          </Link>
        }
      />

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
                  className={`rounded px-3.5 py-1.5 text-[14px] font-semibold ${focus} ${state === value ? "bg-ink text-white" : "text-ink/75 hover:text-ink"}`}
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

          <p role="status" className="mt-4 rounded-md bg-cyan/10 px-4 py-3 text-[15px] font-semibold text-cyan-ink empty:hidden">
            {message}
          </p>
          <p className="mt-4 mb-3 text-[14px] text-graphite" aria-live="polite">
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
                  <div aria-hidden className="aspect-square rounded-md bg-paper p-1">
                    <ProductArt kind={p.art} color={p.color} />
                  </div>
                  <div className="min-w-0">
                    <Link href={`/admin/products/${p.id}`} className={`block truncate text-[15px] font-semibold hover:underline hover:underline-offset-4 ${focus}`}>
                      {p.name}
                    </Link>
                    <p className="text-[13px] text-graphite">
                      {p.id}, edited {formatDay(`${p.updated}T12:00:00Z`)}
                    </p>
                  </div>
                  <p className="col-start-2 text-[14px] text-graphite md:col-start-auto">
                    {p.categoryName}
                    <span className="block text-[13px]">
                      {p.groupName}, {pluralise(p.variationIds.length, "variation")}
                    </span>
                  </p>
                  <p className="col-start-2 text-[14px] md:col-start-auto">
                    <span className="font-semibold">{formatCedi(p.price)}</span>
                    <span className="text-graphite"> / {p.unitLabel}</span>
                  </p>
                  <div className="col-start-2 flex items-center gap-2.5 md:col-start-auto">
                    <Switch checked={p.status === "published"} onChange={(on) => setStatus(p.id, on ? "published" : "draft")} label={`Show ${p.name} in the shop`} />
                    <span className={`w-12 text-[13px] font-semibold ${p.status === "published" ? "text-ink" : "text-graphite"}`}>{p.status === "published" ? "Live" : "Draft"}</span>
                  </div>
                  <div className="col-start-2 flex items-center gap-4 md:col-start-auto md:justify-end">
                    <Link href={`/admin/products/${p.id}`} className={`rounded-sm text-[14px] font-semibold text-cyan-ink hover:underline ${focus}`}>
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
