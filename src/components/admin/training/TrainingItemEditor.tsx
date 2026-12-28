"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { trainingCollection } from "@/queries/admin";
import { adminTrainingService } from "@/services";
import type { CourseFormProps, TrainingItemEditorProps } from "@/types/admin";
import type { TrainingSession } from "@/types/site";
import { isNotFound, saveFailure, toCourseInput } from "@/utils/adminContent";
import { addBack } from "@/utils/adminRestore";
import { adminError, adminInput, adminLabel, adminPanel, adminTextarea } from "@/utils/adminUi";
import { blankCourse } from "@/utils/siteContent";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import ItemNotFound from "@/components/empty-state/admin/ItemNotFound";
import { AddedNote, ItemPage, QueryErrorNote } from "../collection/ItemPage";
import ItemEditorSkeleton from "@/components/skeleton/admin/ItemEditorSkeleton";
import Switch from "../Switch";

const BACK = { href: "/admin/training", label: "All courses" };
const viewTraining = { label: "View training page", onClick: () => window.open("/training", "_blank", "noopener") };

function CourseForm({ initial, isNew }: CourseFormProps) {
  const id = useId();
  const router = useRouter();
  const writes = useCollectionWrites(trainingCollection.keys, adminTrainingService);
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

  const save = async () => {
    try {
      const body = toCourseInput(course);
      const result = isNew ? await writes.create.mutateAsync(body) : await writes.update.mutateAsync({ id: course.id, patch: body });
      notify.success(isNew ? "Course added" : "Changes saved", { description: result.title, action: viewTraining });
      if (isNew) return router.replace(`/admin/training/${result.id}?added=1`);
      setSaved(result);
      setCourse(result);
      setMessage("Saved. The training page shows these details now.");
    } catch (err) {
      const failed = saveFailure(err);
      setErrors(failed.fields);
      setMessage(failed.message);
      const first = Object.keys(failed.fields)[0];
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      /* field errors stay next to their fields; the toast points at them */
      if (first) notify.error(err, { title: "Check the highlighted fields" });
      else notify.error(err, { title: isNew ? "Couldn’t add the course" : "Couldn’t save your changes", retry: () => void save() });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (writes.create.isPending || writes.update.isPending) return;
    const next: Record<string, string> = {};
    if (!course.title.trim()) next.title = "Give the course a name.";
    if (!(course.price >= 0) || Number.isNaN(course.price)) next.price = "Enter the price, or 0 for free.";
    if (!course.duration.trim()) next.duration = "Enter how long it runs, such as 6 weeks.";
    if (!course.period.trim()) next.period = "Enter when it runs.";
    setErrors(next);
    if (Object.keys(next).length) {
      setMessage("Fix the highlighted fields, then save.");
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      notify.warning("Check the highlighted fields", { id: "admin-form-check" });
      return;
    }
    await save();
  };

  /* Undo adds the course again (courses have no order to put it back in) */
  const remove = () => {
    const gone = saved;
    const restore = () =>
      addBack({ writes: { create: writes.create }, input: toCourseInput(gone), index: -1, current: () => undefined }).then(
        () => notify.success("Course restored", { description: gone.title }),
        (err) => notify.error(err, { title: "Couldn’t restore the course" }),
      );
    writes.remove.mutate(gone.id, {
      onSuccess: () => {
        notify.success("Course deleted", { description: gone.title, undo: () => void restore() });
        router.push(BACK.href);
      },
      onError: (err) => notify.error(err, { title: "Couldn’t delete the course", retry: remove }),
    });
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
      onDelete={isNew ? undefined : remove}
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
              <input
                id={`${id}-title`}
                value={course.title}
                onChange={(e) => set({ title: e.target.value })}
                aria-invalid={!!errors.title || undefined}
                className={adminInput}
              />
              {err("title")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-desc`} className={adminLabel}>
                What it covers
              </label>
              <textarea
                id={`${id}-desc`}
                rows={4}
                value={course.description}
                onChange={(e) => set({ description: e.target.value })}
                className={adminTextarea}
              />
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
                aria-invalid={!!errors.seats || undefined}
                className={adminInput}
              />
              {err("seats")}
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-[15px] font-semibold">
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
export default function TrainingItemEditor({ courseId, added }: TrainingItemEditorProps) {
  const queryClient = useQueryClient();
  const detail = useQuery({ ...trainingCollection.detail(courseId ?? "", queryClient), enabled: !!courseId });
  if (!courseId) return <CourseForm initial={blankCourse()} isNew />;
  const course = detail.data;
  if (!course && detail.error && !isNotFound(detail.error)) return <QueryErrorNote error={detail.error} />;
  if (!course && detail.isPending) return <ItemEditorSkeleton label="Loading course" side="fields" />;
  if (!course) return <ItemNotFound back={BACK} title="This course wasn't found" />;
  return (
    <>
      <AddedNote show={added} noun="course" />
      <CourseForm key={course.id} initial={course} isNew={false} />
    </>
  );
}
