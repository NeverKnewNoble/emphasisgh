"use client";

import { useId, useState } from "react";
import { useCheckPromo } from "@/hooks/useCheckout";
import { useSavedPromo } from "@/hooks/useCart";
import { errorManager, isApiError } from "@/services";
import type { PromoCodeProps } from "@/types/cart";
import { formatCedi } from "@/utils/format";
import { promoDiscount, savePromo } from "@/utils/cart";
import { notify } from "@/utils/toast";
import { focus } from "@/utils/ui";

/* "Have a promo code?" disclosure with a code field. A code that passes the check is kept on
   the device and sent with the order; the server prices it again when the order is placed. */
export default function PromoCode({ subtotal }: PromoCodeProps) {
  const id = useId();
  const check = useCheckPromo();
  const saved = useSavedPromo();
  const [message, setMessage] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const applied = saved && subtotal !== undefined && promoDiscount(saved, subtotal) > 0 ? saved : null;

  const [code, setCode] = useState(saved?.code ?? "");

  /* not a <form>: checkout puts this inside its own form */
  const apply = async () => {
    if (!code.trim()) {
      setInvalid(true);
      setMessage("Enter a code first.");
      return;
    }
    if (subtotal === undefined) {
      setInvalid(false);
      setMessage(`Add something to your cart first, then apply ${code.trim().toUpperCase()}.`);
      return;
    }
    try {
      const result = await check.mutateAsync({ code: code.trim(), subtotal });
      savePromo({ ...result, subtotal });
      setInvalid(false);
      setMessage(null);
      notify.success("Promo code applied", { description: `${result.code}: ${result.label}, ${formatCedi(result.discount)} off` });
    } catch (err) {
      /* a code that doesn't work is said under the field; a failed check (connection, server) is a toast with "Try again" */
      if (isApiError(err) && err.retryable) {
        setInvalid(false);
        setMessage(null);
        notify.error(err, { title: "Couldn’t check that code", retry: () => void apply() });
        return;
      }
      setInvalid(true);
      setMessage(errorManager.message(err));
    }
  };

  /* "Remove": the code can be put back from the toast */
  const remove = () => {
    const previous = saved;
    savePromo(null);
    notify.info("Promo code removed", {
      description: previous?.code,
      undo: previous ? () => savePromo(previous) : undefined,
    });
  };

  return (
    <details className="group text-left" open={applied ? true : undefined}>
      <summary className={`flex cursor-pointer list-none items-center justify-center gap-2 rounded-sm text-[15px] font-semibold ${focus}`}>
        Have a promo code?
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-open:rotate-180" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="mt-4 flex gap-2">
        <label htmlFor={`${id}-code`} className="sr-only">
          Promo code
        </label>
        <input
          id={`${id}-code`}
          name="code"
          autoComplete="off"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void apply();
            }
          }}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-status`}
          className="h-11 min-w-0 flex-1 rounded-md border border-line px-3 text-[15px] uppercase outline-none focus:border-ink focus:ring-2 focus:ring-cyan/30"
        />
        <button
          type="button"
          onClick={() => void apply()}
          disabled={check.isPending}
          className={`h-11 rounded-md bg-ink px-4 text-[14px] font-semibold text-white hover:bg-ink-soft disabled:opacity-60 ${focus}`}
        >
          {check.isPending ? "Checking…" : "Apply"}
        </button>
      </div>
      <p id={`${id}-status`} role="status" className="mt-2 text-[14px] text-graphite empty:hidden">
        {message ??
          (applied && (
            <>
              {applied.code}: {applied.label}, {formatCedi(applied.discount)} off.{" "}
              <button
                type="button"
                onClick={remove}
                className={`rounded-sm font-semibold text-ink underline underline-offset-4 ${focus}`}
              >
                Remove
              </button>
            </>
          ))}
      </p>
    </details>
  );
}
