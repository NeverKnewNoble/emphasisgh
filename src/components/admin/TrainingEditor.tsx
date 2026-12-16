"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { EditorProps } from "@/types/admin";
import type { TrainingSession } from "@/types/site";
import { adminError, adminIconButton, adminInput, adminLabel, adminPanel, adminTextarea, move } from "@/utils/adminUi";
import { formatCedi } from "@/utils/format";
import { SITE_DEFAULTS, resetSiteContent, saveSiteContent } from "@/utils/siteContent";
import { textLink } from "@/utils/ui";
import PageHeader from "./PageHeader";
import SaveBar, { EditorSkeleton } from "./SaveBar";
import Switch from "./Switch";

let key = 0;
const blankSession = (): TrainingSession => ({
  id: `course-${Date.now()}-${key++}`,
  title: "",
  description: "",
  price: 0,
  duration: "",
  period: "",
  open: true,
});

function TrainingForm({ initial }: EditorProps<TrainingSession[]>) {
  const id = useId();
  const [sessions, setSessions] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const dirty = JSON.stringify(sessions) !== JSON.stringify(initial);

  const update = (sid: string, patch: Partial<TrainingSession>) => {
    setSessions((l) => l.map((s) => (s.id === sid ? { ...s, ...patch } : s)));
    setMessage(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    for (const s of sessions) {
      if (!s.title.trim()) next[`${s.id}-title`] = "Give the course a name.";
      if (!(s.price >= 0) || Number.isNaN(s.price)) next[`${s.id}-price`] = "Enter the price, or 0 for free.";
      if (!s.duration.trim()) next[`${s.id}-duration`] = "Enter how long it runs, such as 6 weeks.";
      if (!s.period.trim()) next[`${s.id}-period`] = "Enter when it runs.";
    }
    setErrors(next);
    if (Object.keys(next).length) return setMessage("Fix the highlighted fields, then save.");
    saveSiteContent({ training: sessions });
    setMessage("Saved. The training page shows these courses now.");
  };

  const err = (k: string) => errors[k] && <p className={adminError}>{errors[k]}</p>;

  return (
    <form noValidate onSubmit={onSubmit}>
      <PageHeader
        title="Training"
        description="Courses on the training page, with their price, how long they run and when. Applications arrive on WhatsApp."
        actions={
          <Link href="/training" target="_blank" className={textLink}>
            View the training page
          </Link>
        }
      />

      <ol className="flex flex-col gap-4">
        {sessions.map((s, i) => {
          const f = `${id}-${s.id}`;
          return (
            <li key={s.id} className={`${adminPanel} overflow-hidden ${s.open ? "" : "opacity-70"}`}>
              <div className="flex flex-wrap items-center gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
                <span className="min-w-0 flex-1 truncate text-[16px] font-semibold max-sm:basis-[calc(100%-2.5rem)]">
                  {s.title || "New course"}
                  {s.price > 0 && <span className="ml-2 font-normal text-graphite">{formatCedi(s.price)}</span>}
                </span>
                <label className="flex items-center gap-2 text-[15px] text-graphite">
                  Taking applications
                  <Switch checked={s.open} onChange={(on) => update(s.id, { open: on })} label={`${s.title || "Course"} is taking applications`} />
                </label>
                <div className="flex">
                  <button type="button" className={adminIconButton} disabled={i === 0} onClick={() => setSessions((l) => move(l, i, i - 1))} aria-label="Move up">
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 15 6-6 6 6" />
                    </svg>
                  </button>
                  <button type="button" className={adminIconButton} disabled={i === sessions.length - 1} onClick={() => setSessions((l) => move(l, i, i + 1))} aria-label="Move down">
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <button type="button" className={adminIconButton} onClick={() => setSessions((l) => l.filter((x) => x.id !== s.id))} aria-label={`Delete ${s.title || "course"}`}>
                    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label htmlFor={`${f}-title`} className={adminLabel}>
                    Course name
                  </label>
                  <input id={`${f}-title`} value={s.title} onChange={(e) => update(s.id, { title: e.target.value })} aria-invalid={!!errors[`${s.id}-title`] || undefined} className={adminInput} />
                  {err(`${s.id}-title`)}
                </div>
                <div>
                  <label htmlFor={`${f}-price`} className={adminLabel}>
                    Price (GH₵)
                  </label>
                  <input
                    id={`${f}-price`}
                    type="number"
                    min={0}
                    step="1"
                    inputMode="decimal"
                    value={Number.isNaN(s.price) ? "" : s.price}
                    onChange={(e) => update(s.id, { price: e.target.valueAsNumber })}
                    aria-invalid={!!errors[`${s.id}-price`] || undefined}
                    className={adminInput}
                  />
                  {err(`${s.id}-price`)}
                </div>
                <div>
                  <label htmlFor={`${f}-seats`} className={adminLabel}>
                    Places left <span className="font-normal text-graphite">(optional)</span>
                  </label>
                  <input
                    id={`${f}-seats`}
                    type="number"
                    min={0}
                    value={s.seats ?? ""}
                    onChange={(e) => update(s.id, { seats: e.target.value === "" ? undefined : Math.max(0, e.target.valueAsNumber) })}
                    className={adminInput}
                  />
                </div>
                <div>
                  <label htmlFor={`${f}-duration`} className={adminLabel}>
                    Duration
                  </label>
                  <input
                    id={`${f}-duration`}
                    value={s.duration}
                    onChange={(e) => update(s.id, { duration: e.target.value })}
                    placeholder="6 weeks"
                    aria-invalid={!!errors[`${s.id}-duration`] || undefined}
                    className={adminInput}
                  />
                  {err(`${s.id}-duration`)}
                </div>
                <div className="sm:col-span-1 lg:col-span-3">
                  <label htmlFor={`${f}-period`} className={adminLabel}>
                    When it runs
                  </label>
                  <input
                    id={`${f}-period`}
                    value={s.period}
                    onChange={(e) => update(s.id, { period: e.target.value })}
                    placeholder="Saturdays, 9am to 1pm, from 10 January 2027"
                    aria-invalid={!!errors[`${s.id}-period`] || undefined}
                    className={adminInput}
                  />
                  {err(`${s.id}-period`)}
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label htmlFor={`${f}-desc`} className={adminLabel}>
                    What it covers
                  </label>
                  <textarea id={`${f}-desc`} rows={2} value={s.description} onChange={(e) => update(s.id, { description: e.target.value })} className={adminTextarea} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => {
          setSessions((l) => [...l, blankSession()]);
          setMessage(null);
        }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-line py-4 text-[16px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink"
      >
        <span aria-hidden className="text-[21px] leading-none">+</span>
        Add a course
      </button>

      <SaveBar
        dirty={dirty}
        message={message}
        onDiscard={() => {
          setSessions(initial);
          setErrors({});
          setMessage(null);
        }}
        onReset={() => {
          resetSiteContent("training");
          setSessions(SITE_DEFAULTS.training);
          setErrors({});
          setMessage("The original courses are back.");
        }}
      />
    </form>
  );
}

export default function TrainingEditor() {
  const content = useLoadedSiteContent();
  if (!content) return <EditorSkeleton />;
  return <TrainingForm initial={content.training} />;
}
