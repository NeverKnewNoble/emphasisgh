"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { trainingCollection } from "@/queries/admin";
import { adminTrainingService } from "@/services";
import type { TrainingSession } from "@/types/site";
import { toCourseInput } from "@/utils/adminContent";
import { addBack } from "@/utils/adminRestore";
import { formatCedi, pluralise } from "@/utils/format";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import { AddButton, TileFallback, TileGrid } from "../collection/AdminTiles";
import { QueryErrorNote } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import TileGridSkeleton from "@/components/skeleton/admin/TileGridSkeleton";

/* The admin Training page: one tile per course; selecting a tile opens the course */
export default function TrainingList() {
  const { data: courses, error } = useQuery(trainingCollection.list());
  const writes = useCollectionWrites(trainingCollection.keys, adminTrainingService);
  if (error && !courses) return <QueryErrorNote error={error} />;
  if (!courses) return <TileGridSkeleton label="Loading courses" mediaRatio="16 / 7" />;

  /* each write says in a toast once it is saved, or why it wasn't; the switch and delete offer Undo */
  const setOpen = (c: TrainingSession, on: boolean) =>
    writes.toggle.mutate(
      { id: c.id, patch: { open: on } },
      {
        onSuccess: () => notify.success(on ? "Taking applications" : "Applications closed", { description: c.title, undo: () => setOpen(c, !on) }),
        onError: (err) => notify.error(err, { title: `Couldn’t ${on ? "open" : "close"} applications`, retry: () => setOpen(c, on) }),
      },
    );
  /* Undo adds the course again (courses have no order to put it back in) */
  const restore = (c: TrainingSession) =>
    addBack({ writes: { create: writes.create }, input: toCourseInput(c), index: -1, current: () => undefined }).then(
      () => notify.success("Course restored", { description: c.title }),
      (err) => notify.error(err, { title: "Couldn’t restore the course" }),
    );
  const remove = (c: TrainingSession) =>
    writes.remove.mutate(c.id, {
      onSuccess: () => notify.success("Course deleted", { description: c.title, undo: () => void restore(c) }),
      onError: (err) => notify.error(err, { title: `Couldn’t delete ${c.title}`, retry: () => remove(c) }),
    });
  const open = courses.filter((c) => c.open).length;

  return (
    <>
      <PageHeader
        title="Training"
        description="Courses on the training page. Select a course to see and edit its details. Applications arrive on WhatsApp."
        actions={
          <>
            <Link href="/training" target="_blank" className={`${textLink} self-center`}>
              View the training page
            </Link>
            <AddButton href="/admin/training/new" label="Add a course" />
          </>
        }
      />
      <p className="mb-4 text-[15px] text-graphite">
        {pluralise(courses.length, "course")}, {open} taking applications.
      </p>

      <TileGrid
        items={courses}
        noun="course"
        mediaRatio="16 / 7"
        getKey={(c) => c.id}
        href={(c) => `/admin/training/${c.id}`}
        render={(c) => ({
          media: <TileFallback label={c.duration || "Course"} tone={c.open ? "cyan" : "ink"} />,
          title: c.title,
          lines: [
            <span key="p" className="font-semibold text-ink">
              {c.price > 0 ? formatCedi(c.price) : "Free"}
            </span>,
            c.period,
            c.seats !== undefined ? `${pluralise(c.seats, "place")} left` : null,
          ],
          badge: c.open ? undefined : { label: "Closed", tone: "ink" },
          dimmed: !c.open,
        })}
        toggle={{
          label: "Taking applications",
          checked: (c) => c.open,
          onChange: setOpen,
        }}
        /* the API has no reorder for courses yet (no PUT /api/admin/training/order), so the move arrows are left out */
        onDelete={remove}
        addTiles={[{ label: "Add a course", href: "/admin/training/new" }]}
      />
    </>
  );
}
