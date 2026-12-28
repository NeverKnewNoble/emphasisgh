"use client";

import { useState } from "react";
import type { FieldProps, FormErrorProps, PasswordInputProps } from "@/types/auth";

/* Shared pieces of the sign-in, sign-up, forgot and reset password forms */

export const authInput =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[16px] text-ink placeholder:text-graphite/70 outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-orange";

export const authTextLink =
  "rounded-sm font-semibold text-cyan-ink underline-offset-4 hover:underline outline-none focus-visible:underline";

export const authSubmit =
  "mt-2 disabled:opacity-60 h-12 rounded-full bg-ink text-[16px] font-semibold text-white transition-colors hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan";

export function Field({ label, hint, htmlFor, aside, error, children }: FieldProps) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={htmlFor} className="text-[15px] font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-2 text-[14px] font-semibold text-orange">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="mt-2 text-[14px] text-graphite">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function PasswordInput({ id, autoComplete, describedBy, name = "password", invalid }: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={shown ? "text" : "password"}
        required
        minLength={autoComplete === "current-password" ? undefined : 8}
        autoComplete={autoComplete}
        aria-describedby={invalid ? `${id}-error` : describedBy}
        aria-invalid={invalid || undefined}
        className={`${authInput} pr-18`}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-pressed={shown}
        aria-label={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-1.5 right-1.5 rounded-sm px-3 text-[14px] font-semibold text-graphite transition-colors hover:text-ink outline-none focus-visible:outline-2 focus-visible:outline-cyan"
      >
        {shown ? "Hide" : "Show"}
      </button>
    </div>
  );
}

/* the form-level message (wrong password, network…) above the submit button */
export function FormError({ message }: FormErrorProps) {
  return (
    <p role="alert" className="rounded-md bg-orange/[0.08] px-4 py-3 text-[15px] font-semibold text-ink empty:hidden">
      {message}
    </p>
  );
}
