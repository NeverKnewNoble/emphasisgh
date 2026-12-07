"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { adminSignIn } from "@/utils/adminSession";
import { nameFromEmail } from "@/utils/session";
import { primaryButton } from "@/utils/ui";

const input =
  "h-12 w-full rounded-md border border-line bg-white px-4 text-[15px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

export default function AdminLoginForm() {
  const id = useId();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-5 py-16">
      <Link href="/" className="mb-8 flex items-center gap-2.5 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan">
        <Image src="/brand/emfarsis-mark.svg" alt="" width={64} height={30} className="h-8 w-auto" priority />
        <Image src="/brand/emfarsis-wordmark.svg" alt="EMFARSIS" width={132} height={28} className="h-5 w-auto brightness-0 invert" priority />
      </Link>

      <div className="w-full max-w-md rounded-md bg-white p-7 sm:p-9">
        <h1 className="font-display text-[1.7rem] font-semibold tracking-[-0.03em]">Staff sign-in</h1>
        <p className="mt-2 text-[15px] text-graphite">Manage orders, products and categories for the shop.</p>

        <form
          className="mt-8 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
            setBusy(true);
            // TODO: check the staff account on the server. This only remembers the person in this browser.
            adminSignIn({ name: nameFromEmail(email), email, role: "Owner" });
            router.push("/admin");
          }}
        >
          <div>
            <label htmlFor={`${id}-email`} className="mb-2 block text-[14px] font-semibold">
              Staff email
            </label>
            <input id={`${id}-email`} name="email" type="email" required autoComplete="username" className={input} />
          </div>
          <div>
            <label htmlFor={`${id}-password`} className="mb-2 block text-[14px] font-semibold">
              Password
            </label>
            <div className="relative">
              <input id={`${id}-password`} name="password" type={shown ? "text" : "password"} required autoComplete="current-password" className={`${input} pr-18`} />
              <button
                type="button"
                onClick={() => setShown((s) => !s)}
                aria-pressed={shown}
                aria-label={shown ? "Hide password" : "Show password"}
                className="absolute inset-y-1.5 right-1.5 rounded-sm px-3 text-[13px] font-semibold text-graphite outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
              >
                {shown ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy} className={`${primaryButton} mt-1 h-12 disabled:opacity-60`}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-6 border-t border-line pt-5 text-[14px] text-graphite">Staff accounts are created by the shop owner. Forgot your password? Ask the owner to reset it.</p>
      </div>

      <Link href="/" className="mt-6 rounded-sm text-[14px] font-semibold text-white/70 outline-none hover:text-white focus-visible:outline-2 focus-visible:outline-cyan">
        Back to the shop
      </Link>
    </div>
  );
}
