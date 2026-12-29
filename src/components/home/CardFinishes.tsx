import Link from "next/link";
import Carousel from "./Carousel";
import type { CardRenderProps, FinishEffect } from "@/types/home";
import { discounted, formatCedi } from "@/utils/format";
import { businessCardHref, FINISH_DISCOUNT, FINISHES } from "@/utils/sampleData";

const EFFECTS: Record<FinishEffect, React.CSSProperties> = {
  gloss: {
    backgroundImage:
      "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.55) 42%, transparent 52%)",
  },
  spot: {},
  foil: {},
  kraft: {
    backgroundImage:
      "radial-gradient(rgba(60,40,20,0.18) 1px, transparent 1.2px), radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1.2px)",
    backgroundSize: "7px 7px, 11px 11px",
    backgroundPosition: "0 0, 3px 5px",
  },
  linen: {
    backgroundImage:
      "repeating-linear-gradient(0deg, rgba(17,17,17,0.05) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(17,17,17,0.05) 0 1px, transparent 1px 3px)",
  },
};

const FOIL_TEXT: React.CSSProperties = {
  backgroundImage: "linear-gradient(100deg, #b8862e, #f5dd9a 45%, #c99a3d 60%, #f0d48a)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

/* A front + back pair of cards, drawn at 85 × 55mm proportions */
function CardRender({ f }: CardRenderProps) {
  const radius = f.rounded ? "rounded-[10%/15%]" : "rounded-[2px]";
  const shadow = "shadow-[0_18px_30px_-14px_rgba(17,17,17,0.45),0_2px_4px_rgba(17,17,17,0.08)]";
  return (
    <div className="relative h-full w-full">
      {/* back of card */}
      <div
        className={`absolute left-[26%] top-[18%] aspect-85/55 w-[58%] rotate-[8deg] ${radius} ${shadow} grid place-items-center`}
        style={{ background: f.back }}
      >
        <img src="/brand/emfarsis-wordmark.svg" alt="" className="w-[52%]" />
      </div>

      {/* front of card */}
      <div
        className={`absolute bottom-[20%] left-[12%] aspect-85/55 w-[62%] rotate-[-5deg] overflow-hidden ${radius} ${shadow} flex flex-col justify-between p-[6%]`}
        style={{ background: f.front, color: f.text }}
      >
        {f.effect && <div aria-hidden className="absolute inset-0" style={EFFECTS[f.effect]} />}
        <img
          src="/brand/emfarsis-wordmark.svg"
          alt=""
          className="relative w-[40%]"
          style={
            f.effect === "spot"
              ? { filter: "drop-shadow(0 0 0.5px rgba(255,255,255,0.9)) drop-shadow(0 1px 1.5px rgba(255,255,255,0.35))" }
              : f.effect === "foil"
                ? { filter: "sepia(1) saturate(2.2) hue-rotate(5deg) brightness(1.15)" }
                : undefined
          }
        />
        <div className="relative leading-tight">
          <p
            className="font-display text-[clamp(0.47rem,0.85vw,0.66rem)] font-semibold tracking-[-0.01em]"
            style={f.effect === "foil" ? FOIL_TEXT : undefined}
          >
            Ama Mensah
          </p>
          <p className="mt-[3%] text-[clamp(0.36rem,0.59vw,0.48rem)] opacity-70">
            Studio lead · 020 000 0000
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CardFinishes() {
  return (
    <section aria-labelledby="finishes-title" className="bg-white py-16 sm:py-20">
      <div className="reveal mx-auto max-w-360">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 lg:px-10">
          <div>
            <h2
              id="finishes-title"
              className="font-display text-[clamp(1.61rem,2.98vw,2.38rem)] font-bold leading-[1.1] tracking-[-0.02em]"
            >
              Business cards by finish
            </h2>
            <p className="mt-2 text-[16px] text-graphite">
              Every finish is 30% off until 8 December. Prices are for 100 cards.
            </p>
          </div>
          <Link
            href="/shop/business-cards"
            className="text-[15px] font-semibold text-cyan-ink underline-offset-4 hover:underline focus-visible:underline outline-none"
          >
            See all business cards
          </Link>
        </div>

        <Carousel labelledBy="finishes-title" itemsLabel="finishes">
          {FINISHES.map((f) => {
            const now = discounted(f.was, FINISH_DISCOUNT);
            return (
              <li
                key={f.slug}
                className="w-[72%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc((100%-3*1.25rem)/4)]"
              >
                <Link
                  href={businessCardHref(f.slug)}
                  className="group block rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
                >
                  <div className="aspect-square overflow-hidden rounded-md border border-line bg-paper transition-colors group-hover:border-ink/30">
                    <CardRender f={f} />
                  </div>
                  <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">
                    {f.name}
                  </h3>
                  <p className="mt-0.5 text-[14px] text-graphite">{f.detail}</p>
                  <p className="mt-2.5 text-[16px]">
                    <span className="sr-only">Was </span>
                    <s className="text-graphite">{formatCedi(f.was)}</s>{" "}
                    <span className="sr-only">now </span>
                    <span className="font-semibold">{formatCedi(now)}</span>
                  </p>
                  <p className="mt-1 text-[14px] font-semibold text-cyan-ink">
                    You save {formatCedi(f.was - now)}
                  </p>
                </Link>
              </li>
            );
          })}
        </Carousel>
      </div>
    </section>
  );
}
