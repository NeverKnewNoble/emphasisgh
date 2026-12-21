"use client";

import Link from "next/link";
import { useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import type { ReadyItem } from "@/types/site";
import { move } from "@/utils/adminUi";
import { formatCedi, pluralise } from "@/utils/format";
import { hasSizePrices, isSoldOut } from "@/utils/readyItems";
import { textLink } from "@/utils/ui";
import { AddButton, TileGrid } from "./collection/AdminTiles";
import { saveList, useSiteList } from "./collection/ItemPage";
import PageHeader from "./PageHeader";
import { EditorSkeleton } from "./SaveBar";

const sizeSummary = (item: ReadyItem) => {
  if (!item.sizes.length) return "One size";
  const out = item.sizes.filter((s) => s.soldOut).map((s) => s.label);
  const labels = item.sizes.map((s) => s.label).join(", ");
  return out.length ? `${labels}. Sold out: ${out.join(", ")}` : labels;
};

/* The admin "Products for sale" page: one tile per ready-made product; selecting a tile opens it */
export default function ReadyItemsList() {
  const items = useSiteList("readyItems");
  const [message, setMessage] = useState<string | null>(null);
  if (!items) return <EditorSkeleton />;

  const save = (next: ReadyItem[], note: string) => setMessage(saveList("readyItems", next) ?? note);
  const live = items.filter((x) => x.active).length;

  return (
    <>
      <PageHeader
        title="Products for sale"
        description="Finished products you have made and sell as they are. Select a product to see and edit its details."
        actions={
          <>
            <Link href="/ready-made" target="_blank" className={`${textLink} self-center`}>
              View the Ready-made page
            </Link>
            <AddButton href="/admin/ready-made/new" label="Add a product" />
          </>
        }
      />
      <p role="status" className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>
      <p className="mb-4 text-[15px] text-graphite">
        {pluralise(items.length, "product")}, {live} on the site. Featured products also show on the home page.
      </p>

      <TileGrid
        items={items}
        noun="product"
        mediaRatio="1 / 1"
        getKey={(x) => x.id}
        href={(x) => `/admin/ready-made/${x.id}`}
        render={(x) => ({
          media: x.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element -- photo uploaded by the admin
            <img src={x.images[0]} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full p-[10%]">
              <ProductArt kind={x.art} color={x.color} />
            </div>
          ),
          title: x.name,
          lines: [
            <span key="p">
              {x.was !== undefined && x.was > x.price && <s className="mr-1.5">{formatCedi(x.was)}</s>}
              <span className="font-semibold text-ink">
                {hasSizePrices(x) && "From "}
                {formatCedi(x.price)}
              </span>
            </span>,
            sizeSummary(x),
            [x.tag, x.featured ? "Featured" : null].filter(Boolean).join(", ") || null,
          ],
          badge: isSoldOut(x) ? { label: "Sold out", tone: "ink" } : !x.active ? { label: "Hidden", tone: "ink" } : undefined,
          dimmed: !x.active,
        })}
        toggle={{
          label: "On site",
          checked: (x) => x.active,
          onChange: (x, on) => save(items.map((y) => (y.id === x.id ? { ...y, active: on } : y)), `${x.name} is ${on ? "on the site" : "hidden from customers"}.`),
        }}
        onMove={(from, to) => save(move(items, from, to), "Order saved.")}
        onDelete={(x) => save(items.filter((y) => y.id !== x.id), `${x.name} deleted.`)}
        addTiles={[{ label: "Add a product", href: "/admin/ready-made/new" }]}
      />
    </>
  );
}
