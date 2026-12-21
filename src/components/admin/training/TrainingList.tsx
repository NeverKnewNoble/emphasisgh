"use client";

import Link from "next/link";
import { useState } from "react";
import type { TrainingSession } from "@/types/site";
import { move } from "@/utils/adminUi";
import { formatCedi, pluralise } from "@/utils/format";
import { textLink } from "@/utils/ui";
import { AddButton, TileFallback, TileGrid } from "../collection/AdminTiles";
import { saveList, useSiteList } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import { EditorSkeleton } from "../SaveBar";

/* The admin Training page: one tile per course; selecting a tile opens the course */
export default function TrainingList() {
  const courses = useSiteList("training");
  const [message, setMessage] = useState<string | null>(null);
  if (!courses) return <EditorSkeleton />;

  const save = (next: TrainingSession[], note: string) => setMessage(saveList("training", next) ?? note);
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
      <p role="status" className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>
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
          onChange: (c, on) =>
            save(
              courses.map((x) => (x.id === c.id ? { ...x, open: on } : x)),
              `${c.title} is ${on ? "taking applications" : "closed"}.`,
            ),
        }}
        onMove={(from, to) => save(move(courses, from, to), "Order saved.")}
        onDelete={(c) => save(courses.filter((x) => x.id !== c.id), `${c.title} deleted.`)}
        addTiles={[{ label: "Add a course", href: "/admin/training/new" }]}
      />
    </>
  );
}
