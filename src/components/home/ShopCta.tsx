import Image from "next/image";
import Link from "next/link";
import { SHOP_CTA_PHOTO } from "@/utils/sampleData";

export default function ShopCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-white pb-16 sm:pb-20">
      <div className="mx-auto max-w-360 px-5 lg:px-10">
        <div className="reveal relative isolate overflow-hidden rounded-md bg-ink text-white">
          <Image
            src={SHOP_CTA_PHOTO.src}
            alt=""
            fill
            sizes="(min-width: 1440px) 1360px, 100vw"
            className="-z-20 object-cover"
            style={{ objectPosition: SHOP_CTA_PHOTO.position }}
          />
          {/* keeps the words readable over the photo: solid orange behind the text, fading to show the picture */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-linear-to-b from-orange/95 from-45% to-orange/60 md:bg-linear-to-r md:from-orange/95 md:from-35% md:via-orange/50 md:via-70% md:to-orange/15"
          />
          <div className="flex flex-col items-center gap-6 px-6 py-10 text-center sm:px-10 md:flex-row md:justify-between md:py-14 md:text-left lg:px-14">
            <div>
              <h2
                id="cta-title"
                className="font-display text-[clamp(1.27rem,2.21vw,1.78rem)] font-bold leading-[1.1] tracking-[-0.02em] text-balance"
              >
                Ready to put your brand in print?
              </h2>
              <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-white/90">
                Business cards, flyers, banners, apparel and gifts, designed and printed by EMFARSIS.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex shrink-0 rounded-full bg-ink px-8 py-3.5 text-[16px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink motion-reduce:hover:translate-y-0"
            >
              Shop now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
