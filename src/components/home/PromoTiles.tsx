import Link from "next/link";
import { Mug, Tee } from "./art";
import type { PromoArt } from "@/types/home";
import { PROMOS, SALE_ENDS } from "@/utils/sampleData";

/* ---------- Illustrations (stand-ins until product photography is ready) ---------- */

function TeesArt() {
  return (
    <svg viewBox="0 0 520 300" preserveAspectRatio="xMaxYMid slice" className="h-full w-full" aria-hidden>
      {/* rail */}
      <rect x="0" y="0" width="520" height="5" fill="#0587c5" />
      <Tee x={200} fill="#111111" print="type" rotate={4} scale={0.95} />
      <Tee x={320} fill="#ff6600" rotate={-3} scale={0.9} />
      <Tee x={250} fill="#ffffff" print="mark" rotate={-1} />
    </svg>
  );
}

function MugsArt() {
  return (
    <svg viewBox="0 0 520 300" preserveAspectRatio="xMaxYMid slice" className="h-full w-full" aria-hidden>
      <Mug x={385} y={48} body="#111111" scale={0.72}>
        <text
          x="70"
          y="100"
          textAnchor="middle"
          fontFamily="var(--font-unbounded)"
          fontWeight="700"
          fontSize="18"
          fill="#07aaf7"
        >
          Akwaaba
        </text>
      </Mug>
      <Mug x={292} y={108} body="#ffffff" scale={0.95}>
        <image href="/brand/emfarsis-wordmark.svg" x="22" y="70" width="96" height="45" />
      </Mug>
    </svg>
  );
}

/* ---------- Tiles ---------- */

const PROMO_ART: Record<PromoArt, () => React.JSX.Element> = { tees: TeesArt, mugs: MugsArt };

export default function PromoTiles() {
  return (
    <section aria-label="More Cyber Week offers" className="bg-white pb-16 sm:pb-20">
      <div className="mx-auto grid max-w-360 gap-5 px-5 lg:grid-cols-2 lg:px-10">
        {PROMOS.map(({ id, art, ...p }) => {
          const Art = PROMO_ART[art];
          return (
          <article
            key={id}
            aria-labelledby={id}
            className={`reveal lift relative isolate flex min-h-105 flex-col overflow-hidden rounded-md ${p.tone} sm:min-h-115 lg:block`}
          >
            {/* illustration sits to the right on wide screens, on top on small ones */}
            <div className="relative h-60 sm:h-72 lg:absolute lg:inset-0 lg:h-auto">
              <Art />
            </div>

            <div className="relative z-10 mx-4 -mt-10 mb-4 rounded-md bg-ink p-7 text-white shadow-[0_30px_60px_-30px_rgba(17,17,17,0.6)] sm:mx-6 sm:mb-6 sm:p-9 lg:absolute lg:bottom-8 lg:left-8 lg:m-0 lg:w-[min(30rem,52%)]">
              <p className="text-[14px] font-medium text-orange">{p.kicker}</p>
              <h2
                id={id}
                className="mt-3 font-display text-[clamp(1.65rem,2.6vw,2.25rem)] font-bold leading-[1.12] tracking-tight text-balance"
              >
                {p.title}
              </h2>
              <p className="mt-3 max-w-[38ch] text-[15.5px] leading-relaxed text-white/75">
                {p.body}
              </p>
              <p className="mt-4 text-[14px] text-white/55">Ends {SALE_ENDS}</p>
              <Link
                href={p.href}
                className="mt-6 inline-flex rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-ink transition-colors hover:bg-cyan hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
              >
                {p.cta}
              </Link>
            </div>
          </article>
          );
        })}
      </div>
    </section>
  );
}
