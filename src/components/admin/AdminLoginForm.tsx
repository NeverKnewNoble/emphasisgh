"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useStaffSignIn } from "@/hooks/useSignIn";
import { errorManager, isApiError } from "@/services";
import type { StaffSignInInput } from "@/types/services";
import { canRetry } from "@/utils/retry";
import { safeNext } from "@/utils/session";
import { notify } from "@/utils/toast";
import { primaryButton } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

export default function AdminLoginForm() {
  const id = useId();
  const router = useRouter();
  const signIn = useStaffSignIn();
  const busy = signIn.isPending;
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  /* Kept apart from the form so "Try again" on the toast can send the same details */
  const submit = async (details: StaffSignInInput) => {
    setError(null);
    setFields({});
    try {
      const staff = await signIn.mutateAsync(details);
      const first = staff.name.trim().split(/\s+/)[0];
      notify.success(first ? `Welcome back, ${first}` : "Welcome back", { description: "You’re signed in to the shop admin." });
      const next = safeNext(new URLSearchParams(window.location.search).get("next"), "/admin");
      router.replace(next.startsWith("/admin") ? next : "/admin");
    } catch (err) {
      if (isApiError(err) && err.hasFieldErrors) {
        setFields(err.fields);
        notify.error(err, { title: "Couldn’t sign you in", description: "Check the highlighted details and try again." });
      } else {
        setError(errorManager.message(err));
        notify.error(err, { title: "Couldn’t sign you in", retry: canRetry(err) ? () => void submit(details) : undefined });
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-5 py-16">
      <Link href="/" className="mb-8 flex items-center gap-2.5 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan">
        <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={132} height={28} className="h-6 w-auto brightness-0 invert" priority />
      </Link>

      <div className="w-full max-w-md rounded-md bg-white p-7 sm:p-9">
        <h1 className="font-display text-[1.7rem] font-semibold tracking-[-0.02em]">Staff sign-in</h1>
        <p className="mt-2 text-[16px] text-graphite">Manage orders, products and categories for the shop.</p>

        <form
          className="mt-8 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void submit({ email: String(d.get("email") ?? "").trim(), password: String(d.get("password") ?? "") });
          }}
        >
          <div>
            <label htmlFor={`${id}-email`} className="mb-2 block text-[15px] font-semibold">
              Staff email
            </label>
            <input
              id={`${id}-email`}
              name="email"
              type="email"
              required
              autoComplete="username"
              aria-invalid={!!fields.email || undefined}
              aria-describedby={fields.email ? `${id}-email-error` : undefined}
              className={input}
            />
            {fields.email && (
              <p id={`${id}-email-error`} className="mt-2 text-[14px] font-semibold text-orange">
                {fields.email}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={`${id}-password`} className="mb-2 block text-[15px] font-semibold">
              Password
            </label>
            <div className="relative">
              <input id={`${id}-password`} name="password" type={shown ? "text" : "password"} required autoComplete="current-password" className={`${input} pr-18`} />
              <button
                type="button"
                onClick={() => setShown((s) => !s)}
                aria-pressed={shown}
                aria-label={shown ? "Hide password" : "Show password"}
                className="absolute inset-y-1.5 right-1.5 rounded-sm px-3 text-[14px] font-semibold text-graphite outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
              >
                {shown ? "Hide" : "Show"}
              </button>
            </div>
            {fields.password && <p className="mt-2 text-[14px] font-semibold text-orange">{fields.password}</p>}
          </div>
          <p role="alert" className="rounded-md bg-orange/[0.08] px-4 py-3 text-[15px] font-semibold empty:hidden">
            {error}
          </p>
          <button type="submit" disabled={busy} className={`${primaryButton} mt-1 h-12 disabled:opacity-60`}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-6 border-t border-line pt-5 text-[15px] text-graphite">Staff accounts are created by the shop owner. Forgot your password? Ask the owner to reset it.</p>
      </div>

      <Link href="/" className="mt-6 rounded-sm text-[15px] font-semibold text-white/70 outline-none hover:text-white focus-visible:outline-2 focus-visible:outline-cyan">
        Back to the shop
      </Link>
    </div>
  );
}
