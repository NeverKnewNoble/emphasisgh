"use client";

import Link from "next/link";
import { useSession } from "@/hooks/useSession";
import { focus } from "@/utils/ui";

/* The home page banner space while the admin has no banner showing: the same size as the hero
   (a rounded card on phones, the full-width band on computers), "coming soon" for visitors,
   plus a link to add one for signed-in staff */
export default function HeroComingSoon() {
  const { user } = useSession();
  const staff = user?.role === "staff" || user?.role === "owner";

  return (
    <section aria-label="Featured" className="relative isolate mx-4 mt-3 mb-4 overflow-hidden rounded-2xl bg-[#171719] text-white sm:mx-5 sm:mt-4 lg:m-0 lg:rounded-none">
      <h1 className="sr-only">EMFARSIS: printing, branding and design in Accra</h1>
      {/* soft brand glow so the empty space doesn't read as broken */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_20%_30%,rgba(7,170,247,0.18),transparent_70%),radial-gradient(50%_70%_at_85%_80%,rgba(255,102,0,0.14),transparent_70%)]"
      />
      <div className="mx-auto flex max-w-360 flex-col items-center justify-center px-5 py-10 text-center lg:min-h-[clamp(16rem,30vw,26rem)] lg:px-10 lg:py-8">
        <p className="inline-flex rounded-full border border-white/20 px-4 py-1 text-[12px] font-semibold tracking-wide text-white/75 uppercase">
          Banners coming soon
        </p>
        <p className="mt-4 max-w-[24ch] font-display text-[clamp(1.36rem,2.55vw,2.21rem)] leading-[1.08] font-bold tracking-[-0.02em] text-balance">
          Printing, branding and design in Accra
        </p>
        <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-white/70">Our latest offers will show here soon. In the meantime, browse everything we print.</p>
        <Link
          href="/shop"
          className={`mt-5 inline-flex rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-ink transition-colors hover:bg-cyan hover:text-white ${focus}`}
        >
          Shop all products
        </Link>
      </div>

      {/* staff only: one full-width strip along the bottom of the banner space */}
      {staff && (
        <div role="note" className="border-t border-orange/40 bg-orange/10">
          <div className="mx-auto flex max-w-360 flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:px-10">
            <p className="text-[14px] leading-relaxed text-white/80">
              <span className="mr-2 font-bold text-orange">Only staff see this note.</span>
              There is no banner on the home page yet. Add a banner in the admin to fill this space.
            </p>
            <Link
              href="/admin/home-page/new"
              className={`inline-flex shrink-0 items-center justify-center rounded-full bg-orange px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white hover:text-ink ${focus}`}
            >
              Add a banner
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
