"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useForgotPassword } from "@/hooks/useSignIn";
import { errorManager, isApiError } from "@/services";
import { canRetry } from "@/utils/retry";
import { notify } from "@/utils/toast";
import { authInput, authSubmit, authTextLink, Field, FormError } from "./AuthFields";

/* "Forgot password?": emails a reset link. The answer is the same whether or not the account exists. */
export default function ForgotPasswordForm() {
  const id = useId();
  const forgot = useForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const send = async (email: string) => {
    setError(null);
    setFieldError(undefined);
    try {
      await forgot.mutateAsync({ email });
      setSentTo(email);
      notify.success("Reset link sent", { description: `If there’s an account for ${email}, the email is on its way.` });
    } catch (err) {
      if (isApiError(err) && err.field("email")) {
        setFieldError(err.field("email"));
        notify.error(err, { title: "Couldn’t send the link", description: err.field("email") });
      } else {
        setError(errorManager.message(err));
        notify.error(err, { title: "Couldn’t send the link", retry: canRetry(err) ? () => void send(email) : undefined });
      }
    }
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void send(String(new FormData(e.currentTarget).get("email") ?? "").trim());
  };

  return (
    <>
      <h1 className="font-display text-[clamp(1.49rem,2.55vw,1.91rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
        {sentTo ? "Check your email" : "Forgot your password?"}
      </h1>

      {sentTo ? (
        <p className="mt-3 text-[16px] leading-relaxed text-graphite">
          If there&apos;s an account for <span className="font-semibold text-ink">{sentTo}</span>, we&apos;ve sent it a link to choose a new
          password.
        </p>
      ) : (
        <>
          <p className="mt-3 text-[16px] leading-relaxed text-graphite">
            Enter the email address on your account and we&apos;ll send you a link to choose a new one.
          </p>
          <form onSubmit={onSubmit} className="mt-9 flex flex-col gap-5">
            <Field label="Email address" htmlFor={`${id}-email`} error={fieldError}>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                aria-invalid={!!fieldError || undefined}
                aria-describedby={fieldError ? `${id}-email-error` : undefined}
                className={authInput}
              />
            </Field>
            <FormError message={error} />
            <button type="submit" disabled={forgot.isPending} className={authSubmit}>
              {forgot.isPending ? "Sending…" : "Send reset link"}
            </button>
          </form>
        </>
      )}

      <p className="mt-8 border-t border-line pt-6 text-[15px] text-graphite">
        Remembered it?{" "}
        <Link href="/auth/login" className={authTextLink}>
          Sign in
        </Link>
      </p>
    </>
  );
}
