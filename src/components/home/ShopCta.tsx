import Link from "next/link";

export default function ShopCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-white pb-16 sm:pb-20">
      <div className="mx-auto max-w-360 px-5 lg:px-10">
        <div className="reveal overflow-hidden rounded-md bg-orange text-white">
          <div className="flex flex-col items-center gap-6 px-6 py-10 text-center sm:px-10 md:flex-row md:justify-between md:py-9 md:text-left lg:px-14">
            <div>
              <h2
                id="cta-title"
                className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-bold leading-[1.1] tracking-[-0.03em] text-balance"
              >
                Ready to put your brand in print?
              </h2>
              <p className="mt-2 max-w-[52ch] text-[17px] leading-relaxed text-white/90">
                Business cards, flyers, banners, apparel and gifts, designed and printed by EMFARSIS.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex shrink-0 rounded-full bg-ink px-8 py-3.5 text-[17px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
            >
              Shop now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
