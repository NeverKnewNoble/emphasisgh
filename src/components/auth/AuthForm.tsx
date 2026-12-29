"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useGoogleSignIn, useSignIn } from "@/hooks/useSignIn";
import { errorManager, isApiError } from "@/services";
import type { AuthFormProps } from "@/types/auth";
import type { SignInRequest } from "@/types/queries";
import { canRetry } from "@/utils/retry";
import { safeNext } from "@/utils/session";
import { notify } from "@/utils/toast";
import { authInput as input, authSubmit, authTextLink as textLink, Field, FormError, PasswordInput } from "./AuthFields";

/* Google sign-in is switched off for now: the button shows, greyed out, with a "Coming soon" tag.
   Set to false to turn it on (it also needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env). */
const GOOGLE_COMING_SOON = true;

export default function AuthForm({ mode, googleEnabled = false }: AuthFormProps) {
  const id = useId();
  const router = useRouter();
  const signIn = useSignIn();
  const google = useGoogleSignIn();
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const busy = signIn.isPending || google.isPending;
  const showGoogle = GOOGLE_COMING_SOON || googleEnabled;
  const isLogin = mode === "login";

  /* Better Auth sends a failed or cancelled Google sign-in back with ?error=… */
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get("error")) return;
    setError("Google sign-in didn't go through. Please try again, or use your email and password.");
    // a fixed id so React's double effect run in development doesn't stack two
    notify.error("Try again, or use your email and password.", { title: "Google sign-in didn’t go through", id: "google-sign-in" });
  }, []);

  const onGoogle = async () => {
    setError(null);
    setFields({});
    try {
      await google.mutateAsync({ next: safeNext(new URLSearchParams(window.location.search).get("next"), "/account") });
    } catch (err) {
      setError(errorManager.message(err));
      notify.error(err, { title: "Couldn’t open Google", retry: canRetry(err) ? onGoogle : undefined });
    }
  };

  /* Sends the form. Kept apart from onSubmit so "Try again" on the toast can send the same details. */
  const submit = async (req: SignInRequest) => {
    setError(null);
    setFields({});
    try {
      const user = await signIn.mutateAsync(req);
      const first = user.name.trim().split(/\s+/)[0];
      // toast first: the Toaster lives in the root layout, so it stays up after the page changes
      if (isLogin) notify.success(first ? `Welcome back, ${first}` : "Welcome back", { description: "You’re signed in." });
      else
        notify.success("Account created", {
          description: first ? `Welcome to EMFARSIS, ${first}.` : "Welcome to EMFARSIS.",
          action: { label: "Start shopping", onClick: () => router.push("/shop") },
        });
      router.replace(safeNext(new URLSearchParams(window.location.search).get("next"), "/account"));
    } catch (err) {
      setError(errorManager.message(err));
      const title = isLogin ? "Couldn’t sign you in" : "Couldn’t create your account";
      if (isApiError(err) && err.hasFieldErrors) {
        // the login field is "login" on the server and "email" in the form
        setFields({ ...err.fields, ...(err.fields.login ? { email: err.fields.login } : {}) });
        notify.error(err, { title, description: "Check the highlighted details and try again." });
      } else notify.error(err, { title, retry: canRetry(err) ? () => void submit(req) : undefined });
    }
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "").trim();
    void submit(
      isLogin
        ? {
            mode: "login",
            input: { login: text("email"), password: String(data.get("password") ?? ""), remember: data.get("remember") === "on" },
          }
        : {
            mode: "sign-up",
            input: {
              name: text("name"),
              email: text("email"),
              phone: text("phone"),
              password: String(data.get("password") ?? ""),
              // the server rejects anything but true with fields.terms
              terms: (data.get("terms") === "on") as true,
            },
          },
    );
  };

  return (
    <>
      <h1 className="font-display text-[clamp(1.49rem,2.55vw,1.91rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
        {isLogin ? "Sign in" : "Create your account"}
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-graphite">
        {isLogin
          ? "Track orders, reorder past prints and pick up saved designs where you left off."
          : "Save your designs, track every order and reorder in a couple of clicks."}
      </p>

      {showGoogle && (
        <>
          <button
            type="button"
            onClick={GOOGLE_COMING_SOON ? undefined : onGoogle}
            disabled={GOOGLE_COMING_SOON || busy}
            aria-describedby={GOOGLE_COMING_SOON ? `${id}-google-soon` : undefined}
            className="mt-9 flex min-h-12 w-full items-center justify-center gap-3 rounded-md border border-line bg-white px-5 text-[16px] font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-line outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
          >
            <GoogleMark />
            {google.isPending ? "Opening Google…" : "Continue with Google"}
            {GOOGLE_COMING_SOON && (
              <span id={`${id}-google-soon`} className="rounded-full bg-orange px-2.5 py-0.5 text-[12px] font-bold text-white">
                Coming soon
              </span>
            )}
          </button>
          <div className="mt-7 flex items-center gap-4 text-[14px] text-graphite" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            or with your email
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className={`${showGoogle ? "mt-7" : "mt-9"} flex flex-col gap-5`}>
        {!isLogin && (
          <Field label="Full name" htmlFor={`${id}-name`} error={fields.name}>
            <input
              id={`${id}-name`}
              name="name"
              type="text"
              required
              autoComplete="name"
              aria-invalid={!!fields.name || undefined}
              aria-describedby={fields.name ? `${id}-name-error` : undefined}
              className={input}
            />
          </Field>
        )}

        <Field label={isLogin ? "Email or phone number" : "Email address"} htmlFor={`${id}-email`} error={fields.email}>
          <input
            id={`${id}-email`}
            name="email"
            type={isLogin ? "text" : "email"}
            required
            autoComplete={isLogin ? "username" : "email"}
            aria-invalid={!!fields.email || undefined}
            aria-describedby={fields.email ? `${id}-email-error` : undefined}
            className={input}
          />
        </Field>

        {!isLogin && (
          <Field label="Phone number" htmlFor={`${id}-phone`} hint="We'll text you when your order is ready." error={fields.phone}>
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
                aria-describedby={fields.phone ? `${id}-phone-error` : `${id}-phone-hint`}
                aria-invalid={!!fields.phone || undefined}
                className={`${input} rounded-l-none`}
              />
            </div>
          </Field>
        )}

        <Field
          label="Password"
          htmlFor={`${id}-password`}
          hint={isLogin ? undefined : "At least 8 characters."}
          error={fields.password}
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
            invalid={!!fields.password}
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

        {fields.terms && <p className="-mt-2 text-[13px] font-semibold text-orange">{fields.terms}</p>}

        <FormError message={error && !Object.keys(fields).length ? error : null} />

        <button
          type="submit"
          disabled={busy}
          className={authSubmit}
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

/* Google's "G", in its own colours as Google's sign-in branding asks */
function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5 shrink-0">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
