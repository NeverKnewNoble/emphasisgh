"use client";

import { useId, useState } from "react";
import { focus } from "@/utils/ui";

/* "Have a promo code?" disclosure with a code field */
export default function PromoCode() {
  const id = useId();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <details className="group text-left">
      <summary className={`flex cursor-pointer list-none items-center justify-center gap-2 rounded-sm text-[15px] font-semibold ${focus}`}>
        Have a promo code?
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-open:rotate-180" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const code = new FormData(e.currentTarget).get("code")?.toString().trim();
          // TODO: validate codes once checkout exists
          setMessage(code ? `We'll apply ${code.toUpperCase()} when we confirm your order.` : "Enter a code first.");
        }}
      >
        <label htmlFor={`${id}-code`} className="sr-only">
          Promo code
        </label>
        <input
          id={`${id}-code`}
          name="code"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-md border border-line px-3 text-[15px] uppercase outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
        />
        <button type="submit" className={`h-11 rounded-md bg-ink px-4 text-[14px] font-semibold text-white hover:bg-ink-soft ${focus}`}>
          Apply
        </button>
      </form>
      <p role="status" className="mt-2 text-[14px] text-graphite empty:hidden">
        {message}
      </p>
    </details>
  );
}
