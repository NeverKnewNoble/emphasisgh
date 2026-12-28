"use client";

import { useState } from "react";
import EmptyReadyMade from "@/components/empty-state/EmptyReadyMade";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import { useSiteContent } from "@/hooks/useSiteContent";
import { liveItems, readyTags } from "@/utils/readyItems";
import { READY_MADE_PHOTO } from "@/utils/sampleData";
import { focus } from "@/utils/ui";
import ReadyItemCard from "./ReadyItemCard";

const chip = `rounded-full px-4 py-2 text-[15px] font-semibold ring-1 transition-colors ${focus}`;

/* The /ready-made page: finished products the studio sells as they are, with filter chips by tag */
export default function ReadyMadeView() {
  const items = liveItems(useSiteContent().readyItems);
  const tags = readyTags(items);
  const [tag, setTag] = useState<string | null>(null);
  const shown = tag && tags.includes(tag) ? items.filter((i) => i.tag?.trim() === tag) : items;

  return (
    <>
      <div className="relative isolate overflow-hidden bg-ink text-white">
        <HeaderPhoto photo={READY_MADE_PHOTO} />
        <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-20">
          <h1 className="max-w-[18ch] font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
            Ready-made
          </h1>
          <p className="mt-5 max-w-[56ch] text-[18px] leading-relaxed text-white/85">
            T-shirts, caps, mugs and more, designed and made in our studio. Already printed and ready to buy.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-360 px-5 py-12 lg:px-10 lg:py-16">
        {tags.length > 1 && (
          <div role="group" aria-label="Filter by type" className="mb-10 flex flex-wrap gap-2.5">
            {[null, ...tags].map((t) => (
              <button
                key={t ?? "all"}
                type="button"
                aria-pressed={tag === t}
                onClick={() => setTag(t)}
                className={`${chip} ${tag === t ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-line hover:ring-ink/40"}`}
              >
                {t ?? "All"}
              </button>
            ))}
          </div>
        )}

        {shown.length ? (
          <ul className="grid grid-cols-1 gap-x-5 gap-y-10 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {shown.map((item) => (
              <li key={item.id}>
                <ReadyItemCard item={item} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyReadyMade />
        )}
      </div>
    </>
  );
}
