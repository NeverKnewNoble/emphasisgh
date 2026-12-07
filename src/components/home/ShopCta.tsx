import Link from "next/link";

export default function ShopCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-white pb-20 sm:pb-24">
      <div className="mx-auto max-w-360 px-5 lg:px-10">
        <div className="overflow-hidden rounded-md bg-orange text-ink">

          <div className="flex flex-col items-center px-6 py-16 text-center sm:px-12 sm:py-20 lg:py-24">
            <h2
              id="cta-title"
              className="max-w-[18ch] font-display text-[clamp(2rem,4.4vw,3.4rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-balance"
            >
              Ready to put your brand in print?
            </h2>
            <p className="mt-5 max-w-[44ch] text-[clamp(1.05rem,1.5vw,1.2rem)] leading-relaxed text-ink/85">
              Business cards, flyers, banners, apparel and gifts, designed and printed by EMFARSIS.
            </p>
            <Link
              href="/shop"
              className="mt-9 inline-flex rounded-full bg-ink px-9 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink"
            >
              Shop now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
