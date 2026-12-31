"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useReadySectionWrites } from "@/hooks/useReadySections";
import { readyItemsCollection, readySectionsCollection } from "@/queries/admin";
import type { ReadySection } from "@/types/site";
import { adminIconButton, move } from "@/utils/adminUi";
import { pluralise } from "@/utils/format";
import { sectionGroups } from "@/utils/readyItems";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import { AddButton, TileFallback, TileGrid } from "../collection/AdminTiles";
import { QueryErrorNote } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import TileGridSkeleton from "@/components/skeleton/admin/TileGridSkeleton";

const BACK = { href: "/admin/ready-made", label: "Products for sale" };
const newIn = (group?: string) => `/admin/ready-made/sections/new${group ? `?group=${encodeURIComponent(group)}` : ""}`;

/* The admin "Shop sections" page: the Shop page tiles (T-shirts, Caps…) under their group headings */
export default function ReadySectionsList() {
  const { data: sections, error } = useQuery(readySectionsCollection.list());
  const items = useQuery(readyItemsCollection.list()).data;
  const writes = useReadySectionWrites();
  if (error && !sections) return <QueryErrorNote error={error} />;
  if (!sections) return <TileGridSkeleton label="Loading Shop sections" mediaRatio="1 / 1" />;

  const groups = sectionGroups(sections);
  const count = (s: ReadySection) => items?.filter((x) => x.sectionId === s.id).length;

  const setVisible = (s: ReadySection, on: boolean) =>
    writes.toggle.mutate(
      { id: s.id, patch: { visible: on } },
      {
        onSuccess: () =>
          notify.success(on ? "Showing on the Shop page" : "Hidden from the Shop page", { description: s.name, undo: () => setVisible(s, !on) }),
        onError: (err) => notify.error(err, { title: `Couldn’t ${on ? "show" : "hide"} ${s.name}`, retry: () => setVisible(s, on) }),
      },
    );
  const saveOrder = (ids: string[]) =>
    writes.reorder.mutate(ids, {
      onSuccess: () => notify.success("Order saved", { description: "The Shop page shows the sections in this order." }),
      onError: (err) => notify.error(err, { title: "Couldn’t save the order", retry: () => saveOrder(ids) }),
    });
  /* the whole list in its new order, with one group's sections (or the groups themselves) moved */
  const moveInGroup = (group: string, from: number, to: number) =>
    saveOrder(groups.flatMap((g) => (g.group === group ? move(g.items, from, to) : g.items)).map((s) => s.id));
  const moveGroup = (from: number, to: number) => saveOrder(move(groups, from, to).flatMap((g) => g.items.map((s) => s.id)));
  /* no Undo: its picture is deleted from storage; its products stay, without a section */
  const remove = (s: ReadySection) =>
    writes.remove.mutate(s.id, {
      onSuccess: () => notify.success("Section deleted", { description: `${s.name}. Its products are still in Products for sale.` }),
      onError: (err) => notify.error(err, { title: `Couldn’t delete ${s.name}`, retry: () => remove(s) }),
    });

  return (
    <>
      <PageHeader
        back={BACK}
        title="Shop sections"
        description="The picture tiles on the Shop page, under their group headings (Clothing, Bags…). Each product for sale can be put in one section."
        actions={
          <>
            <Link href="/ready-made" target="_blank" className={`${textLink} self-center`}>
              View the Shop page
            </Link>
            <AddButton href={newIn()} label="Add a section" />
          </>
        }
      />
      <p className="mb-6 text-[15px] text-graphite">
        {pluralise(sections.length, "section")} in {pluralise(groups.length, "group")}, {sections.filter((s) => s.visible).length} showing.
      </p>

      {groups.length === 0 && (
        <TileGrid items={[]} noun="section" getKey={() => ""} href={() => undefined} render={() => ({ media: null, title: "" })} addTiles={[{ label: "Add a section", href: newIn() }]} />
      )}

      <div className="flex flex-col gap-10">
        {groups.map((g, gi) => (
          <section key={g.group} aria-label={g.group}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="mr-auto text-[19px] font-bold">
                {g.group} <span className="text-[15px] font-normal text-graphite">({g.items.length})</span>
              </h2>
              <button type="button" className={adminIconButton} disabled={gi === 0} onClick={() => moveGroup(gi, gi - 1)} aria-label={`Move the ${g.group} group up`}>
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 15 6-6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                className={adminIconButton}
                disabled={gi === groups.length - 1}
                onClick={() => moveGroup(gi, gi + 1)}
                aria-label={`Move the ${g.group} group down`}
              >
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            </div>
            <TileGrid
              items={g.items}
              noun="section"
              mediaRatio="1 / 1"
              getKey={(s) => s.id}
              href={(s) => `/admin/ready-made/sections/${s.id}`}
              render={(s) => {
                const n = count(s);
                return {
                  media: s.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
                    <img src={s.picture} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <TileFallback label={s.name} />
                  ),
                  title: s.name,
                  lines: [`/ready-made/c/${s.slug}`, n === undefined ? null : pluralise(n, "product")],
                  badge: !s.visible ? { label: "Hidden", tone: "ink" } : undefined,
                  dimmed: !s.visible,
                };
              }}
              toggle={{ label: "Showing", checked: (s) => s.visible, onChange: setVisible }}
              onMove={(from, to) => moveInGroup(g.group, from, to)}
              onDelete={remove}
              addTiles={[{ label: `Add to ${g.group}`, href: newIn(g.group) }]}
            />
          </section>
        ))}
      </div>
    </>
  );
}
