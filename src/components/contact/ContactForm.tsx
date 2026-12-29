"use client";

import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useSiteContent } from "@/hooks/useSiteContent";
import { errorManager, formsService, isApiError } from "@/services";
import { notify } from "@/utils/toast";
import { focus } from "@/utils/ui";

const SUBJECTS = ["General enquiry", "Request a quote", "Design support", "Delivery enquiry", "Partnership / bulk order", "Other"];

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[15px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30 user-invalid:border-orange";

/* "Send a message" form. The message is saved for the studio (POST /api/contact), then
   WhatsApp opens with it typed out (or an email, with the link underneath). */
export default function ContactForm() {
  const { whatsapp, email } = useSiteContent().contact;
  const id = useId();
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [sent, setSent] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const send = useMutation({ mutationFn: formsService.sendContact.bind(formsService) });

  const compose = (form: HTMLFormElement) => {
    const d = new FormData(form);
    return [
      `Hello EMFARSIS, ${subject.toLowerCase()} from ${d.get("name")}.`,
      "",
      String(d.get("message") ?? ""),
      "",
      `Email: ${d.get("email")}`,
      ...(d.get("phone") ? [`Phone: ${d.get("phone")}`] : []),
    ].join("\n");
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const text = compose(form);
    setErrors({});
    setFormError(null);
    try {
      await send.mutateAsync({
        name: String(d.get("name") ?? ""),
        email: String(d.get("email") ?? ""),
        phone: String(d.get("phone") ?? ""),
        subject,
        message: String(d.get("message") ?? ""),
      });
    } catch (err) {
      if (isApiError(err) && err.hasFieldErrors) {
        setErrors(err.fields);
        notify.error(err, { title: "Please check the form", description: "We’ve marked what needs changing." });
      } else {
        setFormError(errorManager.message(err));
        notify.error(err, { title: "Your message didn’t send", retry: isApiError(err) && err.retryable ? () => form.requestSubmit() : undefined });
      }
      return;
    }
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setSent(text);
    notify.success("Message sent — we’ll reply soon", { description: "WhatsApp has opened with it typed out too." });
  };

  const fieldError = (name: string) =>
    errors[name] ? (
      <p id={`${id}-${name}-error`} className="mt-1.5 text-[14px] font-semibold text-orange">
        {errors[name]}
      </p>
    ) : null;
  const describedBy = (name: string) => (errors[name] ? `${id}-${name}-error` : undefined);

  if (sent) {
    return (
      <div role="status" className="animate-pop-in rounded-md border border-line p-8 text-center">
        <span aria-hidden className="mx-auto grid size-16 place-items-center rounded-full bg-cyan/15 text-cyan-ink">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h2 className="mt-5 font-display text-[21px] font-bold tracking-[-0.02em]">Your message is ready in WhatsApp</h2>
        <p className="mx-auto mt-2 max-w-[42ch] text-[15px] leading-relaxed text-graphite">
          Press send in WhatsApp and we will reply within working hours. No WhatsApp?{" "}
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(sent)}`}
            className={`rounded-sm font-semibold text-cyan-ink underline underline-offset-4 ${focus}`}
          >
            Send it by email instead
          </a>
          .
        </p>
        <button type="button" onClick={() => setSent(null)} className={`mt-6 rounded-sm text-[15px] font-semibold underline underline-offset-4 ${focus}`}>
          Write another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} aria-labelledby={`${id}-title`} className="h-full rounded-md border border-line p-6 sm:p-8">
      <h2 id={`${id}-title`} className="font-display text-[21px] font-bold tracking-[-0.02em]">
        Send a message
      </h2>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className="sr-only">
            Your name
          </label>
          <input
            id={`${id}-name`}
            name="name"
            required
            autoComplete="name"
            placeholder="Your name"
            aria-invalid={!!errors.name || undefined}
            aria-describedby={describedBy("name")}
            className={input}
          />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="sr-only">
            Your email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="Your email"
            aria-invalid={!!errors.email || undefined}
            aria-describedby={describedBy("email")}
            className={input}
          />
          {fieldError("email")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-phone`} className="sr-only">
            Phone number (optional)
          </label>
          <input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="Phone number (optional)"
            aria-invalid={!!errors.phone || undefined}
            aria-describedby={describedBy("phone")}
            className={input}
          />
          {fieldError("phone")}
        </div>
      </div>

      <fieldset className="mt-6">
        <legend className="mb-3 text-[15px] font-semibold">Subject</legend>
        <div className="flex flex-wrap gap-2.5">
          {SUBJECTS.map((s) => (
            <label
              key={s}
              className="cursor-pointer rounded-full border border-line px-4 py-2 text-[15px] transition-colors hover:border-ink/40 has-checked:border-cyan-deep has-checked:bg-cyan-deep has-checked:font-semibold has-checked:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan"
            >
              <input type="radio" name="subject" value={s} checked={subject === s} onChange={() => setSubject(s)} className="sr-only" />
              {s}
            </label>
          ))}
        </div>
        {fieldError("subject")}
      </fieldset>

      <label htmlFor={`${id}-message`} className="sr-only">
        Your message
      </label>
      <textarea
        id={`${id}-message`}
        name="message"
        required
        rows={6}
        aria-invalid={!!errors.message || undefined}
        aria-describedby={describedBy("message")}
        placeholder="Tell us about your project: quantity, size, deadline, any special requirements…"
        className="mt-6 w-full rounded-md border border-line px-4 py-3 text-[15px] outline-none transition-colors placeholder:text-graphite/70 focus:border-ink focus:ring-2 focus:ring-cyan/30 user-invalid:border-orange"
      />
      {fieldError("message")}

      <button
        type="submit"
        disabled={send.isPending}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-orange px-8 py-3.5 text-[16px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
      >
        {send.isPending ? "Sending…" : "Send message"}
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
      {formError && (
        <p role="alert" className="mt-3 text-[15px] font-semibold text-orange">
          {formError}
        </p>
      )}
    </form>
  );
}
