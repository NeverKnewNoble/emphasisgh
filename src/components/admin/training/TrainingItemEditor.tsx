"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { TrainingSession } from "@/types/site";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { textLink } from "@/utils/ui";
import { AddedNote, ItemMissing, ItemPage, saveList, upsert, useSiteList } from "../collection/ItemPage";
import { EditorSkeleton } from "../SaveBar";
import Switch from "../Switch";

const BACK = { href: "/admin/training", label: "All courses" };

const blankCourse = (): TrainingSession => ({
  id: `course-${Date.now()}`,
  title: "",
  description: "",
  price: 0,
  duration: "",
  period: "",
  open: true,
});

function CourseForm({ initial, isNew, all }: { initial: TrainingSession; isNew: boolean; all: TrainingSession[] }) {
  const id = useId();
  const router = useRouter();
  const [course, setCourse] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = isNew || JSON.stringify(course) !== JSON.stringify(saved);

  const set = (patch: Partial<TrainingSession>) => {
    setCourse((c) => ({ ...c, ...patch }));
    setMessage(null);
  };
  const err = (k: string) => errors[k] && <p className={adminError}>{errors[k]}</p>;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!course.title.trim()) next.title = "Give the course a name.";
    if (!(course.price >= 0) || Number.isNaN(course.price)) next.price = "Enter the price, or 0 for free.";
    if (!course.duration.trim()) next.duration = "Enter how long it runs, such as 6 weeks.";
    if (!course.period.trim()) next.period = "Enter when it runs.";
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const failed = saveList("training", upsert(all, course));
    if (failed) return setMessage(failed);
    if (isNew) return router.replace(`/admin/training/${course.id}?added=1`);
    setSaved(course);
    setMessage("Saved. The training page shows these details now.");
  };

  return (
    <ItemPage
      back={BACK}
      noun="course"
      title={isNew ? "Add a course" : saved.title || "Untitled course"}
      description={isNew ? "It appears on the training page once saved." : undefined}
      actions={
        <Link href="/training" target="_blank" className={textLink}>
          View the training page
        </Link>
      }
      dirty={dirty}
      message={message}
      onSubmit={onSubmit}
      onDiscard={() => {
        if (isNew) return router.push(BACK.href);
        setCourse(saved);
        setErrors({});
        setMessage(null);
      }}
      onDelete={
        isNew
          ? undefined
          : () => {
              const failed = saveList("training", all.filter((c) => c.id !== course.id));
              if (failed) return setMessage(failed);
              router.push(BACK.href);
            }
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby={`${id}-about`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-about`} className="text-[17px] font-bold">
            About the course
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-title`} className={adminLabel}>
                Course name
              </label>
              <input id={`${id}-title`} value={course.title} onChange={(e) => set({ title: e.target.value })} aria-invalid={!!errors.title || undefined} className={adminInput} />
              {err("title")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-desc`} className={adminLabel}>
                What it covers
              </label>
              <textarea id={`${id}-desc`} rows={4} value={course.description} onChange={(e) => set({ description: e.target.value })} className={adminTextarea} />
            </div>
            <div>
              <label htmlFor={`${id}-duration`} className={adminLabel}>
                Duration
              </label>
              <input
                id={`${id}-duration`}
                value={course.duration}
                onChange={(e) => set({ duration: e.target.value })}
                placeholder="6 weeks"
                aria-invalid={!!errors.duration || undefined}
                className={adminInput}
              />
              {err("duration")}
            </div>
            <div>
              <label htmlFor={`${id}-period`} className={adminLabel}>
                When it runs
              </label>
              <input
                id={`${id}-period`}
                value={course.period}
                onChange={(e) => set({ period: e.target.value })}
                placeholder="Saturdays, 9am to 1pm, from 10 January 2027"
                aria-invalid={!!errors.period || undefined}
                className={adminInput}
              />
              {err("period")}
            </div>
          </div>
        </section>

        <section aria-labelledby={`${id}-booking`} className={`${adminPanel} p-5`}>
          <h2 id={`${id}-booking`} className="text-[17px] font-bold">
            Price and places
          </h2>
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <label htmlFor={`${id}-price`} className={adminLabel}>
                Price (GH₵)
              </label>
              <input
                id={`${id}-price`}
                type="number"
                min={0}
                step="1"
                inputMode="decimal"
                value={Number.isNaN(course.price) ? "" : course.price}
                onChange={(e) => set({ price: e.target.valueAsNumber })}
                aria-invalid={!!errors.price || undefined}
                className={adminInput}
              />
              {err("price")}
            </div>
            <div>
              <label htmlFor={`${id}-seats`} className={adminLabel}>
                Places left <span className="font-normal text-graphite">(optional)</span>
              </label>
              <input
                id={`${id}-seats`}
                type="number"
                min={0}
                value={course.seats ?? ""}
                onChange={(e) => set({ seats: e.target.value === "" ? undefined : Math.max(0, e.target.valueAsNumber) })}
                className={adminInput}
              />
            </div>
            <label className="flex items-center justify-between gap-3 text-[15px] font-semibold">
              Taking applications
              <Switch checked={course.open} onChange={(open) => set({ open })} label="Taking applications" />
            </label>
          </div>
        </section>
      </div>
    </ItemPage>
  );
}

/* The admin page of one course; leave out courseId to add a new one */
export default function TrainingItemEditor({ courseId, added }: { courseId?: string; added?: boolean }) {
  const all = useSiteList("training");
  if (!all) return <EditorSkeleton />;
  if (!courseId) return <CourseForm initial={blankCourse()} isNew all={all} />;
  const course = all.find((c) => c.id === courseId);
  if (!course) return <ItemMissing back={BACK} noun="course" />;
  return (
    <>
      <AddedNote show={added} noun="course" />
      <CourseForm key={course.id} initial={course} isNew={false} all={all} />
    </>
  );
}
