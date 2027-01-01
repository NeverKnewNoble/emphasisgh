"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteContent } from "@/hooks/useSiteContent";
import type { BandPhoto } from "@/types/site";
import { formatDate } from "@/utils/format";
import { DEALS_PHOTO, HEADER_PHOTOS, READY_MADE_PHOTO } from "@/utils/sampleData";

interface Block {
  href: string;
  kicker: string;
  title: string;
  body: string;
  cta: string;
  photo: BandPhoto;
  badge?: string;
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden>
      <path d="M4 10h11m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* Three square blocks on the home page pointing to Shop (ready-made), Promotions and Training.
   The Promotions block uses its own picture from the admin Promotions page, or the sale banner picture without one. */
export default function PromoBlocks() {
  const { promoPage } = useSiteContent();

  const blocks: Block[] = [
    {
      href: "/ready-made",
      kicker: "Shop",
      title: "Printed and ready to go",
      body: "T-shirts, mugs and more, finished and waiting. Pick a size and order.",
      cta: "Visit the shop",
      photo: READY_MADE_PHOTO,
    },
    {
      href: "/sale",
      kicker: "Promotions",
      title: promoPage.title || "Promotions",
      body: "Promo prices on cards, flyers, banners, mugs and stickers.",
      cta: "See the promotions",
      photo: promoPage.blockImage
        ? { src: promoPage.blockImage, position: promoPage.blockPosition }
        : promoPage.image
          ? { src: promoPage.image, position: promoPage.imagePosition }
          : DEALS_PHOTO,
      badge: promoPage.endsOn ? `Ends ${formatDate(promoPage.endsOn)}` : undefined,
    },
    {
      href: "/training",
      kicker: "Training",
      title: "Learn design and print",
      body: "Hands-on courses at the studio, for beginners and working designers.",
      cta: "View courses",
      photo: HEADER_PHOTOS.training,
    },
  ];

  return (
    <section aria-label="Shop, promotions and training" className="bg-white pb-16 sm:pb-20">
      <ul className="mx-auto grid max-w-360 gap-5 px-5 md:grid-cols-3 lg:px-10">
        {blocks.map((b) => (
          <li key={b.href} className="reveal">
            <Link
              href={b.href}
              className="lift group relative isolate flex aspect-4/3 flex-col justify-end overflow-hidden rounded-md bg-ink p-6 text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-cyan sm:aspect-video sm:p-8 md:aspect-square"
            >
              <Image
                src={b.photo.src}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                unoptimized={/^https?:/.test(b.photo.src)}
                className="-z-20 object-cover transition-transform duration-500 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                style={b.photo.position ? { objectPosition: b.photo.position } : undefined}
              />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-ink/90 from-15% via-ink/45 to-ink/5" />

              {b.badge && (
                <p className="absolute top-5 left-5 rounded-full bg-orange px-3 py-1 text-[13px] font-bold sm:top-6 sm:left-6">{b.badge}</p>
              )}
              <p className={`text-[14px] font-semibold ${b.href === "/sale" ? "text-orange" : "text-cyan"}`}>{b.kicker}</p>
              <h2 className="mt-2 font-display text-[clamp(1.27rem,1.87vw,1.7rem)] font-bold leading-[1.1] tracking-tight text-balance">{b.title}</h2>
              <p className="mt-2 max-w-[34ch] text-[15px] leading-relaxed text-white/80">{b.body}</p>
              <span className="mt-5 inline-flex items-center gap-2 self-start rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-ink transition-colors group-hover:bg-cyan group-hover:text-white">
                {b.cta}
                <Arrow />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
