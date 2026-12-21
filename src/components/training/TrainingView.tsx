"use client";

import { useId, useRef, useState } from "react";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import { useSiteContent } from "@/hooks/useSiteContent";
import { HEADER_PHOTOS } from "@/utils/sampleData";
import { formatCedi } from "@/utils/format";
import { focus } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[16px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30 user-invalid:border-orange";
const label = "mb-1.5 block text-[16px] font-semibold";

/* Courses with price, duration and dates, and a simple application form.
   Applications are sent on WhatsApp until there's a server to receive them. */
export default function TrainingView() {
  const id = useId();
  const { training, contact } = useSiteContent();
  const open = training.filter((t) => t.open);
  const [course, setCourse] = useState("");
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const chosen = training.find((t) => t.id === course) ?? open[0];

  const apply = (courseId: string) => {
    setCourse(courseId);
    setSent(false);
    formRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    formRef.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = [
      `Hello EMFARSIS, I'd like to apply for training: ${chosen?.title}.`,
      chosen ? `${chosen.duration}, ${chosen.period}, ${formatCedi(chosen.price)}` : "",
      "",
      `Name: ${d.get("name")}`,
      `Phone: ${d.get("phone")}`,
      ...(d.get("email") ? [`Email: ${d.get("email")}`] : []),
      `Experience: ${d.get("level")}`,
      ...(d.get("message") ? ["", String(d.get("message"))] : []),
    ].join("\n");
    window.open(`https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setSent(true);
  };

  return (
    <>
      <div className="relative isolate overflow-hidden bg-ink text-white">
        <HeaderPhoto photo={HEADER_PHOTOS.training} />
        <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-20">
          <p className="text-[16px] font-semibold text-cyan">Training</p>
          <h1 className="mt-3 max-w-[20ch] font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
            Learn design and printing with us
          </h1>
          <p className="mt-5 max-w-[54ch] text-[18px] leading-relaxed text-white/75">
            Practical courses in our Accra studio, taught on real jobs. Pick a course, apply below, and we’ll call you to confirm your place.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-16">
        {open.length === 0 ? (
          <p className="text-[18px] text-graphite">No courses are open right now. Contact us to hear about the next one.</p>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {open.map((t) => (
              <li key={t.id} className="reveal lift flex flex-col rounded-md border border-line p-6">
                <h2 className="font-display text-[23px] font-bold leading-tight tracking-[-0.02em]">{t.title}</h2>
                {t.description && <p className="mt-3 text-[16px] leading-relaxed text-ink/80">{t.description}</p>}
                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5 text-[16px]">
                  <div>
                    <dt className="text-[15px] text-graphite">Price</dt>
                    <dd className="font-display text-[21px] font-bold">{t.price > 0 ? formatCedi(t.price) : "Free"}</dd>
                  </div>
                  <div>
                    <dt className="text-[15px] text-graphite">Duration</dt>
                    <dd className="text-[18px] font-semibold">{t.duration}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[15px] text-graphite">When</dt>
                    <dd className="font-semibold">{t.period}</dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                  {t.seats !== undefined && (
                    <span className={`text-[15px] font-semibold ${t.seats > 0 ? "text-cyan-ink" : "text-orange"}`}>
                      {t.seats > 0 ? `${t.seats} places left` : "Fully booked"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => apply(t.id)}
                    disabled={t.seats === 0}
                    className={`ml-auto rounded-full bg-orange px-6 py-3 text-[16px] font-semibold text-white transition-colors hover:bg-[#e65c00] disabled:bg-graphite/40 ${focus}`}
                  >
                    Apply
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {open.length > 0 && (
          <section aria-labelledby={`${id}-apply`} className="mx-auto mt-16 max-w-2xl scroll-mt-40">
            <form ref={formRef} onSubmit={onSubmit} className="scroll-mt-40 rounded-md border border-line p-6 sm:p-8">
              <h2 id={`${id}-apply`} className="font-display text-[25px] font-bold tracking-[-0.02em]">
                Apply for a course
              </h2>
              <p className="mt-1.5 text-[16px] text-graphite">Sending opens WhatsApp with your application typed out. Nothing is paid until we confirm your place.</p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor={`${id}-course`} className={label}>
                    Course
                  </label>
                  <select
                    id={`${id}-course`}
                    value={chosen?.id ?? ""}
                    onChange={(e) => {
                      setCourse(e.target.value);
                      setSent(false);
                    }}
                    className={input}
                  >
                    {open.map((t) => (
                      <option key={t.id} value={t.id} disabled={t.seats === 0}>
                        {t.title}, {t.duration} ({t.price > 0 ? formatCedi(t.price) : "free"})
                      </option>
                    ))}
                  </select>
                  {chosen && <p className="mt-1.5 text-[15px] text-graphite">{chosen.period}</p>}
                </div>
                <div>
                  <label htmlFor={`${id}-name`} className={label}>
                    Full name
                  </label>
                  <input id={`${id}-name`} name="name" required autoComplete="name" className={input} />
                </div>
                <div>
                  <label htmlFor={`${id}-phone`} className={label}>
                    Phone or WhatsApp
                  </label>
                  <input id={`${id}-phone`} name="phone" type="tel" required autoComplete="tel" inputMode="tel" className={input} />
                </div>
                <div>
                  <label htmlFor={`${id}-email`} className={label}>
                    Email <span className="font-normal text-graphite">(optional)</span>
                  </label>
                  <input id={`${id}-email`} name="email" type="email" autoComplete="email" className={input} />
                </div>
                <div>
                  <label htmlFor={`${id}-level`} className={label}>
                    Your experience
                  </label>
                  <select id={`${id}-level`} name="level" className={input} defaultValue="Complete beginner">
                    <option>Complete beginner</option>
                    <option>Some experience</option>
                    <option>Already working in design or print</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`${id}-message`} className={label}>
                    Anything we should know? <span className="font-normal text-graphite">(optional)</span>
                  </label>
                  <textarea
                    id={`${id}-message`}
                    name="message"
                    rows={3}
                    className="w-full rounded-md border border-line px-4 py-3 text-[16px] outline-none transition-colors focus:border-ink focus:ring-2 focus:ring-cyan/30"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-6 inline-flex items-center justify-center rounded-full bg-orange px-8 py-3.5 text-[17px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
              >
                Send application
              </button>
              <p role="status" className="mt-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
                {sent ? "Your application is ready in WhatsApp. Press send there and we'll call you to confirm." : ""}
              </p>
            </form>
          </section>
        )}
      </div>
    </>
  );
}
