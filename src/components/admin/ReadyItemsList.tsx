"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import ProductArt from "@/components/products/ProductArt";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { adminQueries, readyItemsCollection, readySectionsCollection } from "@/queries/admin";
import { adminReadyItemsService } from "@/services";
import { move } from "@/utils/adminUi";
import type { ReadyItem } from "@/types/site";
import { formatCedi, pluralise } from "@/utils/format";
import { hasSizePrices, isSoldOut, sizeSummary } from "@/utils/readyItems";
import { notify } from "@/utils/toast";
import { focus, textLink } from "@/utils/ui";
import { AddButton, TileGrid } from "./collection/AdminTiles";
import { QueryErrorNote } from "./collection/ItemPage";
import PageHeader from "./PageHeader";
import ShopPageSettings from "./ready/ShopPageSettings";
import TileGridSkeleton from "@/components/skeleton/admin/TileGridSkeleton";

/* The admin "Products for sale" page: one tile per ready-made product; selecting a tile opens it */
export default function ReadyItemsList() {
  const { data: items, error } = useQuery(readyItemsCollection.list());
  const settings = useQuery(adminQueries.settings());
  const sections = useQuery(readySectionsCollection.list()).data;
  const writes = useCollectionWrites(readyItemsCollection.keys, adminReadyItemsService);
  if (error && !items) return <QueryErrorNote error={error} />;
  if (settings.error && !settings.data) return <QueryErrorNote error={settings.error} />;
  if (!items || !settings.data) return <TileGridSkeleton label="Loading products for sale" mediaRatio="1 / 1" />;
  const sectionName = (x: ReadyItem) => sections?.find((s) => s.id === x.sectionId)?.name;

  /* each write says in a toast once it is saved, or why it wasn't; the switch offers Undo */
  const setOnSite = (x: ReadyItem, on: boolean) =>
    writes.toggle.mutate(
      { id: x.id, patch: { active: on } },
      {
        onSuccess: () =>
          notify.success(on ? "Showing on the site" : "Hidden from customers", {
            description: x.name,
            undo: () => setOnSite(x, !on),
          }),
        onError: (err) => notify.error(err, { title: `Couldn’t ${on ? "show" : "hide"} ${x.name}`, retry: () => setOnSite(x, on) }),
      },
    );
  const saveOrder = (ids: string[]) =>
    writes.reorder.mutate(ids, {
      onSuccess: () => notify.success("Order saved", { description: "The Shop page shows them in this order." }),
      onError: (err) => notify.error(err, { title: "Couldn’t save the order", retry: () => saveOrder(ids) }),
    });
  /* no Undo: carts and orders point at the product's id, so it can't come back as it was */
  const remove = (x: ReadyItem) =>
    writes.remove.mutate(x.id, {
      onSuccess: () => notify.success("Product deleted", { description: x.name }),
      onError: (err) => notify.error(err, { title: `Couldn’t delete ${x.name}`, retry: () => remove(x) }),
    });
  const live = items.filter((x) => x.active).length;

  return (
    <>
      <PageHeader
        title="Products for sale"
        description="Finished products you have made and sell as they are. Select a product to see and edit its details."
        actions={
          <>
            <Link href="/ready-made" target="_blank" className={`${textLink} self-center`}>
              View the Shop page
            </Link>
            <Link
              href="/admin/ready-made/sections"
              className={`inline-flex min-h-13 items-center gap-2.5 rounded-full border-2 border-cyan-ink bg-white px-6 text-[17px] font-bold text-cyan-ink transition-colors hover:bg-cyan/10 ${focus}`}
            >
              Shop sections
            </Link>
            <AddButton href="/admin/ready-made/new" label="Add a product" />
          </>
        }
      />
      <ShopPageSettings initial={settings.data.shop_page} />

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
            [sectionName(x) ?? x.tag, x.colors.length ? `${x.colors.length} colours` : null, x.featured ? "Featured" : null].filter(Boolean).join(", ") ||
              null,
          ],
          badge: isSoldOut(x) ? { label: "Sold out", tone: "ink" } : !x.active ? { label: "Hidden", tone: "ink" } : undefined,
          dimmed: !x.active,
        })}
        toggle={{
          label: "On site",
          checked: (x) => x.active,
          onChange: setOnSite,
        }}
        onMove={(from, to) => saveOrder(move(items, from, to).map((x) => x.id))}
        onDelete={remove}
        addTiles={[{ label: "Add a product", href: "/admin/ready-made/new" }]}
      />
    </>
  );
}
