"use client";

import { useId, useState } from "react";
import { useSiteContent } from "@/hooks/useSiteContent";

const field =
  "h-12 w-full border-b border-white/20 bg-transparent text-[16px] text-white outline-none transition-colors placeholder:text-white/50 focus:border-cyan user-invalid:border-orange";

/* Footer "Quick quote" form. There is no mail server yet, so sending opens WhatsApp
   with the request typed out, like the contact page form. */
export default function FooterQuote() {
  const { whatsapp } = useSiteContent().contact;
  const id = useId();
  const [sent, setSent] = useState(false);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = [
      `Hello EMFARSIS, a quote request from ${d.get("name")}.`,
      "",
      String(d.get("message") ?? ""),
      "",
      `Phone: ${d.get("phone")}`,
      ...(d.get("email") ? [`Email: ${d.get("email")}`] : []),
    ].join("\n");
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setSent(true);
    e.currentTarget.reset();
  };

  return (
    <form onSubmit={onSubmit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="font-display text-[22px] font-bold tracking-[-0.01em]">
        Quick quote
      </h2>
      <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <label className="block">
          <span className="sr-only">Your name</span>
          <input name="name" required autoComplete="name" placeholder="Name *" className={field} />
        </label>
        <label className="block">
          <span className="sr-only">Phone number</span>
          <input name="phone" type="tel" required autoComplete="tel" placeholder="Phone *" className={field} />
        </label>
        <label className="block sm:col-span-2">
          <span className="sr-only">Email (optional)</span>
          <input name="email" type="email" autoComplete="email" placeholder="Email" className={field} />
        </label>
        <label className="block sm:col-span-2">
          <span className="sr-only">What would you like printed?</span>
          <textarea
            name="message"
            required
            rows={2}
            placeholder="What would you like printed? *"
            className={`${field} h-auto resize-none py-3`}
          />
        </label>
      </div>
      <button
        type="submit"
        className="mt-6 w-full rounded-full bg-orange px-8 py-3.5 text-[17px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-orange/90 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan motion-reduce:hover:translate-y-0"
      >
        Send on WhatsApp
      </button>
      <p role="status" className="mt-3 min-h-6 text-[15px] text-white/60">
        {sent ? "Your request is ready in WhatsApp: press send there and we will reply with a price." : ""}
      </p>
    </form>
  );
}
