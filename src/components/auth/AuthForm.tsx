"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { AuthFormProps, FieldProps, PasswordInputProps } from "@/types/auth";
import { nameFromEmail, signIn } from "@/utils/session";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[15px] text-ink placeholder:text-graphite/70 outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

function Field({ label, hint, htmlFor, aside, children }: FieldProps) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={htmlFor} className="text-[14px] font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="mt-2 text-[13px] text-graphite">
          {hint}
        </p>
      )}
    </div>
  );
}

function PasswordInput({ id, autoComplete, describedBy }: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name="password"
        type={shown ? "text" : "password"}
        required
        minLength={8}
        autoComplete={autoComplete}
        aria-describedby={describedBy}
        className={`${input} pr-18`}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-pressed={shown}
        aria-label={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-1.5 right-1.5 rounded-sm px-3 text-[13px] font-semibold text-graphite transition-colors hover:text-ink outline-none focus-visible:outline-2 focus-visible:outline-cyan"
      >
        {shown ? "Hide" : "Show"}
      </button>
    </div>
  );
}

const textLink =
  "rounded-sm font-semibold text-cyan-ink underline-offset-4 hover:underline outline-none focus-visible:underline";

export default function AuthForm({ mode }: AuthFormProps) {
  const id = useId();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const name = String(data.get("name") ?? "").trim() || nameFromEmail(email);
    setBusy(true);
    // TODO: send to the accounts backend. For now this only remembers the person in this browser.
    signIn({ name, email });
    router.push("/");
  };

  return (
    <>
      <h1 className="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-[1.1] tracking-[-0.035em]">
        {isLogin ? "Sign in" : "Create your account"}
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-graphite">
        {isLogin
          ? "Track orders, reorder past prints and pick up saved designs where you left off."
          : "Save your designs, track every order and reorder in a couple of clicks."}
      </p>

      <form onSubmit={onSubmit} className="mt-9 flex flex-col gap-5">
        {!isLogin && (
          <Field label="Full name" htmlFor={`${id}-name`}>
            <input id={`${id}-name`} name="name" type="text" required autoComplete="name" className={input} />
          </Field>
        )}

        <Field label={isLogin ? "Email or phone number" : "Email address"} htmlFor={`${id}-email`}>
          <input
            id={`${id}-email`}
            name="email"
            type={isLogin ? "text" : "email"}
            required
            autoComplete={isLogin ? "username" : "email"}
            className={input}
          />
        </Field>

        {!isLogin && (
          <Field label="Phone number" htmlFor={`${id}-phone`} hint="We'll text you when your order is ready.">
            <div className="flex">
              <span
                aria-hidden
                className="flex items-center rounded-l-md border border-r-0 border-line bg-paper px-3.5 text-[15px] text-graphite"
              >
                +233
              </span>
              <input
                id={`${id}-phone`}
                name="phone"
                type="tel"
                required
                autoComplete="tel-national"
                inputMode="numeric"
                pattern="0?[0-9]{9}"
                placeholder="20 000 0000"
                aria-describedby={`${id}-phone-hint`}
                className={`${input} rounded-l-none`}
              />
            </div>
          </Field>
        )}

        <Field
          label="Password"
          htmlFor={`${id}-password`}
          hint={isLogin ? undefined : "At least 8 characters."}
          aside={
            isLogin ? (
              <Link href="/auth/forgot-password" className={`text-[14px] ${textLink}`}>
                Forgot password?
              </Link>
            ) : undefined
          }
        >
          <PasswordInput
            id={`${id}-password`}
            autoComplete={isLogin ? "current-password" : "new-password"}
            describedBy={isLogin ? undefined : `${id}-password-hint`}
          />
        </Field>

        {isLogin ? (
          <label className="flex items-center gap-3 text-[15px]">
            <input type="checkbox" name="remember" className="size-4.5 accent-ink" />
            Keep me signed in
          </label>
        ) : (
          <label className="flex items-start gap-3 text-[14px] leading-relaxed text-graphite">
            <input type="checkbox" name="terms" required className="mt-1 size-4.5 shrink-0 accent-ink" />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="font-semibold text-ink underline underline-offset-2">
                terms of sale
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-semibold text-ink underline underline-offset-2">
                privacy policy
              </Link>
              .
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-2 disabled:opacity-60 h-12 rounded-full bg-ink text-[15px] font-semibold text-white transition-colors hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan"
        >
          {busy ? (isLogin ? "Signing in…" : "Creating account…") : isLogin ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-[15px] text-graphite">
        {isLogin ? "New to EMFARSIS? " : "Already have an account? "}
        <Link href={isLogin ? "/auth/sign-up" : "/auth/login"} className={textLink}>
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </>
  );
}
