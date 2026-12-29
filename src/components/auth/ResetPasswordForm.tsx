"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { useResetPassword } from "@/hooks/useSignIn";
import { errorManager, isApiError } from "@/services";
import { canRetry } from "@/utils/retry";
import { notify } from "@/utils/toast";
import { authSubmit, authTextLink, Field, FormError, PasswordInput } from "./AuthFields";

/* The page the emailed link opens: /auth/reset-password?token=… */
export default function ResetPasswordForm() {
  const id = useId();
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const reset = useResetPassword();
  const [error, setError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [linkError, setLinkError] = useState<string | null>(token ? null : "This link isn't complete. Ask for a new one.");

  const save = async (password: string) => {
    setError(null);
    setPasswordError(undefined);
    try {
      await reset.mutateAsync({ token, password });
      notify.success("Password reset", { description: "Sign in with your new password." });
      router.replace("/auth/login?reset=1");
    } catch (err) {
      const title = "Couldn’t reset your password";
      if (isApiError(err) && err.field("token")) {
        setLinkError(err.message);
        notify.error(err, {
          title: "This link has expired",
          description: "Ask for a new one and use it straight away.",
          action: { label: "Send a new link", onClick: () => router.push("/auth/forgot-password") },
        });
      } else if (isApiError(err) && err.field("password")) {
        setPasswordError(err.field("password"));
        notify.error(err, { title, description: err.field("password") });
      } else {
        setError(errorManager.message(err));
        notify.error(err, { title, retry: canRetry(err) ? () => void save(password) : undefined });
      }
    }
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void save(String(new FormData(e.currentTarget).get("password") ?? ""));
  };

  return (
    <>
      <h1 className="font-display text-[clamp(1.49rem,2.55vw,1.91rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
        Choose a new password
      </h1>

      {linkError ? (
        <>
          <p className="mt-3 text-[16px] leading-relaxed text-graphite">{linkError}</p>
          <Link href="/auth/forgot-password" className={`mt-8 inline-flex w-full items-center justify-center ${authSubmit}`}>
            Send a new link
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-[16px] leading-relaxed text-graphite">You&apos;ll use it to sign in from now on.</p>
          <form onSubmit={onSubmit} className="mt-9 flex flex-col gap-5">
            <Field label="New password" htmlFor={`${id}-password`} hint="At least 8 characters." error={passwordError}>
              <PasswordInput id={`${id}-password`} autoComplete="new-password" describedBy={`${id}-password-hint`} invalid={!!passwordError} />
            </Field>
            <FormError message={error} />
            <button type="submit" disabled={reset.isPending} className={authSubmit}>
              {reset.isPending ? "Saving…" : "Save new password"}
            </button>
          </form>
        </>
      )}

      <p className="mt-8 border-t border-line pt-6 text-[15px] text-graphite">
        <Link href="/auth/login" className={authTextLink}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}
