"use client";

import { useId, useState } from "react";
import ProfileSkeleton from "@/components/skeleton/account/ProfileSkeleton";
import SignedOut from "@/components/empty-state/SignedOut";
import { useChangePassword, useDeleteAccount, useSession, useUpdateProfile } from "@/hooks/useSession";
import { useSignOut } from "@/hooks/useSignOut";
import { errorManager, isApiError } from "@/services";
import type { ProfileFieldProps, ProfileFormProps, ProfileSubFormProps } from "@/types/account";
import type { ProfileInput } from "@/types/services";
import { canRetry } from "@/utils/retry";
import { initials } from "@/utils/session";
import { notify } from "@/utils/toast";
import { ghostButton, primaryButton, textLink } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[15px] text-ink placeholder:text-graphite/70 outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

function Field({ label, htmlFor, hint, error, children }: ProfileFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[14px] font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-2 text-[13px] font-semibold text-orange">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="mt-2 text-[13px] text-graphite">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/* current + new password, under "Change password" */
function ChangePasswordForm({ onDone }: ProfileSubFormProps) {
  const id = useId();
  const change = useChangePassword();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="mt-6 grid max-w-xl gap-5 rounded-md border border-line px-5 py-6 sm:px-7"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        setFields({});
        setMessage(null);
        try {
          await change.mutateAsync({ current: String(d.get("current") ?? ""), next: String(d.get("next") ?? "") });
          // the toast says it, so the form can close straight away
          notify.success("Password changed", { description: "Other devices have been signed out. This one stays signed in." });
          form.reset();
          onDone();
        } catch (err) {
          if (isApiError(err)) setFields(err.fields);
          setMessage(errorManager.message(err));
          // not retried from the toast: the form still holds the passwords, so sending again is one click
          notify.error(err, {
            title: "Couldn’t change your password",
            description: isApiError(err) && err.hasFieldErrors ? "Check the highlighted details and try again." : undefined,
          });
        }
      }}
    >
      <Field label="Current password" htmlFor={`${id}-current`} error={fields.current}>
        <input id={`${id}-current`} name="current" type="password" required autoComplete="current-password" className={input} />
      </Field>
      <Field label="New password" htmlFor={`${id}-next`} hint="At least 8 characters." error={fields.next}>
        <input
          id={`${id}-next`}
          name="next"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          aria-describedby={`${id}-next-hint`}
          className={input}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={change.isPending} className={`${primaryButton} disabled:opacity-60`}>
          {change.isPending ? "Saving…" : "Save new password"}
        </button>
        <p role="status" className={`text-[15px] font-semibold empty:hidden ${change.isError ? "text-orange" : "text-cyan-ink"}`}>
          {message}
        </p>
      </div>
    </form>
  );
}

/* password to confirm, under "Delete my account" */
function DeleteAccountForm({ onDone: onCancel }: ProfileSubFormProps) {
  const id = useId();
  const remove = useDeleteAccount();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="mt-4 grid max-w-xl gap-5 rounded-md border border-orange/40 bg-orange/[0.04] px-5 py-6 sm:px-7"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        try {
          await remove.mutateAsync({ password: String(new FormData(e.currentTarget).get("password") ?? "") });
          // useDeleteAccount is already taking the person to the home page; the toast goes with them
          notify.success("Account deleted", { description: "Your profile, saved designs and favourites have been removed." });
        } catch (err) {
          setError(isApiError(err) ? (err.field("password") ?? err.message) : errorManager.message(err));
          notify.error(err, {
            title: "Couldn’t delete your account",
            description: isApiError(err) && err.field("password") ? err.field("password") : undefined,
          });
        }
      }}
    >
      <p className="text-[15px] leading-relaxed">
        This removes your profile, saved designs and favourites. Orders already placed are kept for our records.
      </p>
      <Field label="Your password" htmlFor={`${id}-password`} error={error ?? undefined}>
        <input id={`${id}-password`} name="password" type="password" required autoComplete="current-password" className={input} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={remove.isPending} className={`${primaryButton} bg-orange hover:bg-[#e65c00] disabled:opacity-60`}>
          {remove.isPending ? "Deleting…" : "Delete my account"}
        </button>
        <button type="button" onClick={onCancel} className={`text-[15px] ${textLink}`}>
          Keep my account
        </button>
      </div>
    </form>
  );
}

function ProfileForm({ session }: ProfileFormProps) {
  const id = useId();
  const [status, setStatus] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const save = useUpdateProfile();
  const signOut = useSignOut();
  const [security, setSecurity] = useState<"password" | "delete" | null>(null);
  const invalid = (name: string) =>
    fields[name] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${name}-error` } : {};
  const missing = [!session.phone && "phone number", !session.address && "delivery area"].filter(Boolean) as string[];

  /* Kept apart from the form so "Try again" on the toast can send the same details */
  const saveProfile = async (details: ProfileInput) => {
    setStatus(null);
    setFields({});
    try {
      await save.mutateAsync(details);
      setStatus("Profile saved.");
      notify.success("Profile saved", { description: "We’ll use these details for your next order." });
    } catch (err) {
      setStatus(errorManager.message(err));
      if (isApiError(err) && err.hasFieldErrors) {
        setFields(err.fields);
        notify.error(err, { title: "Couldn’t save your profile", description: "Check the highlighted details and try again." });
      } else notify.error(err, { title: "Couldn’t save your profile", retry: canRetry(err) ? () => void saveProfile(details) : undefined });
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-5">
        <span aria-hidden className="grid size-18 place-items-center rounded-full bg-cyan text-[22px] font-bold text-white">
          {initials(session.name)}
        </span>
        <div>
          <h1 className="font-display text-[clamp(1.53rem,2.55vw,2.04rem)] font-semibold tracking-[-0.02em]">My profile</h1>
          <p className="mt-1 text-[15px] text-graphite">The details we use for proofs, receipts and delivery.</p>
        </div>
      </div>

      {missing.length > 0 && (
        <div className="mt-8 flex gap-4 rounded-md bg-orange/[0.08] px-5 py-4">
          <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-orange text-[14px] font-bold text-white">
            !
          </span>
          <p className="text-[15px] leading-relaxed">
            <span className="font-semibold">Finish your profile.</span> Add your {missing.join(" and ")} so we can text you when an order is ready and
            fill in delivery for you.
          </p>
        </div>
      )}

      <form
        className="mt-10 flex flex-col gap-10"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const text = (k: string) => String(d.get(k) ?? "").trim();
          // "" clears phone, business and address on the server
          void saveProfile({
            name: text("name") || session.name,
            email: text("email") || session.email,
            phone: text("phone"),
            business: text("business"),
            address: text("address"),
            smsUpdates: d.get("sms") === "on",
          });
        }}
        onChange={() => setStatus(null)}
      >
        <fieldset className="rounded-md border border-line px-5 pt-2 pb-6 sm:px-7">
          <legend className="px-2 text-[17px] font-bold">Your details</legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor={`${id}-name`} error={fields.name}>
              <input id={`${id}-name`} name="name" required autoComplete="name" defaultValue={session.name} className={input} {...invalid("name")} />
            </Field>
            <Field label="Email address" htmlFor={`${id}-email`} error={fields.email}>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                defaultValue={session.email}
                className={input}
                {...invalid("email")}
              />
            </Field>
            <Field label="Phone number" htmlFor={`${id}-phone`} hint="For order updates by text or WhatsApp." error={fields.phone}>
              <div className="flex">
                <span aria-hidden className="flex items-center rounded-l-md border border-r-0 border-line bg-paper px-3.5 text-[15px] text-graphite">
                  +233
                </span>
                <input
                  id={`${id}-phone`}
                  name="phone"
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="numeric"
                  pattern="0?[0-9]{9}"
                  placeholder="20 000 0000"
                  defaultValue={session.phone}
                  aria-describedby={`${id}-phone-hint`}
                  className={`${input} rounded-l-none`}
                  {...invalid("phone")}
                />
              </div>
            </Field>
            <Field label="Business or organisation (optional)" htmlFor={`${id}-business`} hint="Printed on receipts and invoices." error={fields.business}>
              <input
                id={`${id}-business`}
                name="business"
                autoComplete="organization"
                defaultValue={session.business}
                aria-describedby={`${id}-business-hint`}
                className={input}
                {...invalid("business")}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="rounded-md border border-line px-5 pt-2 pb-6 sm:px-7">
          <legend className="px-2 text-[17px] font-bold">Delivery</legend>
          <div className="mt-4 grid gap-5">
            <Field label="Delivery area and landmark" htmlFor={`${id}-address`} hint="For example: East Legon, near the A&C Mall." error={fields.address}>
              <input
                id={`${id}-address`}
                name="address"
                autoComplete="street-address"
                defaultValue={session.address}
                aria-describedby={`${id}-address-hint`}
                className={input}
                {...invalid("address")}
              />
            </Field>
            <label className="flex items-start gap-3 text-[15px]">
              <input type="checkbox" name="sms" defaultChecked={session.smsUpdates ?? true} className="mt-0.5 size-4.5 shrink-0 accent-ink" />
              <span>
                Text me when my order is ready
                <span className="block text-[13px] text-graphite">We only message about your orders.</span>
              </span>
            </label>
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={save.isPending} className={`${primaryButton} disabled:opacity-60`}>
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
          <p role="status" className={`text-[15px] font-semibold empty:hidden ${save.isError ? "text-orange" : "text-cyan-ink"}`}>
            {status}
          </p>
        </div>
      </form>

      <section aria-labelledby="security-title" className="mt-14 border-t border-line pt-10">
        <h2 id="security-title" className="text-[17px] font-bold">
          Password and sign-in
        </h2>
        <p className="mt-1.5 text-[15px] text-graphite">Change your password, or sign out of this device.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="button"
            aria-expanded={security === "password"}
            onClick={() => setSecurity((s) => (s === "password" ? null : "password"))}
            className={ghostButton}
          >
            Change password
          </button>
          <button type="button" onClick={() => signOut.mutate()} className={`text-[15px] ${textLink}`}>
            Sign out
          </button>
        </div>
        {security === "password" && <ChangePasswordForm onDone={() => setSecurity(null)} />}

        <p className="mt-8 text-[14px] text-graphite">
          Done with EMFARSIS?{" "}
          <button
            type="button"
            aria-expanded={security === "delete"}
            onClick={() => setSecurity((s) => (s === "delete" ? null : "delete"))}
            className={`text-[14px] ${textLink}`}
          >
            Delete my account
          </button>
        </p>
        {security === "delete" && <DeleteAccountForm onDone={() => setSecurity(null)} />}
      </section>
    </>
  );
}

export default function ProfileView() {
  const { user: session, isPending } = useSession();
  if (isPending) return <ProfileSkeleton />;
  if (!session) return <SignedOut what="your profile" reason="Keep your contact and delivery details in one place so every order is quicker." />;
  return <ProfileForm session={session} />;
}
