import Link from "next/link";
import ProductArt from "@/components/products/ProductArt";
import type { HeroBannerProps } from "@/types/home";
import { focus } from "@/utils/ui";

const ACCENT = {
  cyan: "bg-[radial-gradient(circle_at_50%_40%,#3dbdf9,#07aaf7_45%,#0587c5)]",
  orange: "bg-[radial-gradient(circle_at_50%_40%,#ff8a3d,#ff6600_50%,#d95500)]",
  ink: "bg-[radial-gradient(circle_at_50%_40%,#2f333b,#1c1e22_60%)]",
};

/* A promotional hero slide in the same dark layout as the shirt showcase:
   text on the left, a photo or product drawing on the right */
export default function HeroBanner({ slide, titleId }: HeroBannerProps) {
  return (
    <div className="relative isolate overflow-hidden bg-[#171719] text-white lg:h-full">
      {/* picture: on top on small screens, the right half on large ones */}
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/11] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[56%]">
        <div className={`hero-art absolute inset-0 overflow-hidden lg:[mask-image:linear-gradient(to_right,transparent,black_24%)] ${ACCENT[slide.accent]}`}>
          {slide.image ? (
            // admin uploads can come from any address, so a plain <img> instead of next/image
            <img src={slide.image} alt="" className="h-full w-full object-cover" />
          ) : slide.art ? (
            <div className="mx-auto h-full max-w-[34rem] p-[8%] lg:ml-[22%] lg:p-[6%]">
              <ProductArt kind={slide.art} color={slide.color} />
            </div>
          ) : null}
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-[#171719] to-transparent lg:hidden" />
      </div>

      <div className="relative z-10 lg:flex lg:h-full lg:items-center">
        <div className="mx-auto w-full max-w-360 px-5 pb-14 lg:px-10 lg:pb-0">
          <div className="hero-copy max-w-[34rem]">
            {slide.kicker && (
              <p className="mb-5 inline-flex rounded-full bg-orange px-3.5 py-1.5 text-[14px] font-bold uppercase tracking-[0.08em] text-white">
                {slide.kicker}
              </p>
            )}
            <h2 id={titleId} className="font-display text-[clamp(2.8rem,6.8vw,5.6rem)] font-bold leading-[0.98] tracking-[-0.045em] text-balance">
              {slide.title}
            </h2>
            <p className="mt-6 max-w-[42ch] text-[clamp(1.05rem,1.35vw,1.2rem)] leading-relaxed text-white/75">{slide.body}</p>
            <Link
              href={slide.href}
              className={`mt-9 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-orange px-8 py-4 text-[16px] font-semibold text-white transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-[#e65c00] motion-reduce:hover:translate-y-0 ${focus}`}
            >
              {slide.cta}
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
