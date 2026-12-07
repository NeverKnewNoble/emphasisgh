"use client";

import Link from "next/link";
import { useId, useState } from "react";
import AccountSkeleton from "@/components/account/AccountSkeleton";
import SignedOut from "@/components/empty-state/SignedOut";
import { useSession } from "@/hooks/useSession";
import type { ProfileFieldProps, Session } from "@/types/account";
import { initials, signOut, updateSession } from "@/utils/session";
import { ghostButton, primaryButton, textLink } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[15px] text-ink placeholder:text-graphite/70 outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

function Field({ label, htmlFor, hint, children }: ProfileFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[14px] font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="mt-2 text-[13px] text-graphite">
          {hint}
        </p>
      )}
    </div>
  );
}

function ProfileForm({ session }: { session: Session }) {
  const id = useId();
  const [status, setStatus] = useState<string | null>(null);
  const missing = [!session.phone && "phone number", !session.address && "delivery area"].filter(Boolean) as string[];

  return (
    <>
      <div className="flex flex-wrap items-center gap-5">
        <span aria-hidden className="grid size-18 place-items-center rounded-full bg-cyan text-[24px] font-bold text-white">
          {initials(session.name)}
        </span>
        <div>
          <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-[-0.035em]">My profile</h1>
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
          updateSession({
            name: text("name") || session.name,
            email: text("email") || session.email,
            phone: text("phone") || undefined,
            business: text("business") || undefined,
            address: text("address") || undefined,
            smsUpdates: d.get("sms") === "on",
          });
          setStatus("Profile saved.");
        }}
        onChange={() => setStatus(null)}
      >
        <fieldset className="rounded-md border border-line px-5 pt-2 pb-6 sm:px-7">
          <legend className="px-2 text-[17px] font-bold">Your details</legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Field label="Full name" htmlFor={`${id}-name`}>
              <input id={`${id}-name`} name="name" required autoComplete="name" defaultValue={session.name} className={input} />
            </Field>
            <Field label="Email address" htmlFor={`${id}-email`}>
              <input id={`${id}-email`} name="email" type="email" required autoComplete="email" defaultValue={session.email} className={input} />
            </Field>
            <Field label="Phone number" htmlFor={`${id}-phone`} hint="For order updates by text or WhatsApp.">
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
                />
              </div>
            </Field>
            <Field label="Business or organisation (optional)" htmlFor={`${id}-business`} hint="Printed on receipts and invoices.">
              <input
                id={`${id}-business`}
                name="business"
                autoComplete="organization"
                defaultValue={session.business}
                aria-describedby={`${id}-business-hint`}
                className={input}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="rounded-md border border-line px-5 pt-2 pb-6 sm:px-7">
          <legend className="px-2 text-[17px] font-bold">Delivery</legend>
          <div className="mt-4 grid gap-5">
            <Field label="Delivery area and landmark" htmlFor={`${id}-address`} hint="For example: East Legon, near the A&C Mall.">
              <input
                id={`${id}-address`}
                name="address"
                autoComplete="street-address"
                defaultValue={session.address}
                aria-describedby={`${id}-address-hint`}
                className={input}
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
          <button type="submit" className={primaryButton}>
            Save changes
          </button>
          <p role="status" className="text-[15px] font-semibold text-cyan-ink empty:hidden">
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
          <Link href="/auth/forgot-password" className={ghostButton}>
            Change password
          </Link>
          <button type="button" onClick={signOut} className={`text-[15px] ${textLink}`}>
            Sign out
          </button>
        </div>
      </section>
    </>
  );
}

export default function ProfileView() {
  const session = useSession();
  if (session === null) return <AccountSkeleton label="Loading your profile" />;
  if (!session) return <SignedOut what="your profile" reason="Keep your contact and delivery details in one place so every order is quicker." />;
  return <ProfileForm session={session} />;
}
