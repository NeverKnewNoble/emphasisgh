"use client";

import Link from "next/link";
import { useState } from "react";
import AccountSkeleton from "@/components/account/AccountSkeleton";
import EmptyDesigns from "@/components/empty-state/EmptyDesigns";
import SignedOut from "@/components/empty-state/SignedOut";
import ProductArt from "@/components/products/ProductArt";
import { useSession } from "@/hooks/useSession";
import type { DesignCardProps, DesignsViewProps } from "@/types/account";
import { formatDate, pluralise } from "@/utils/format";
import { focus, orangeButton } from "@/utils/ui";

function DesignCard({ design, whatsapp, onRemove }: DesignCardProps) {
  const approved = design.state === "approved";
  const changes = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello EMFARSIS, I'd like to finish my design "${design.name}".`)}`;

  return (
    <li className="flex flex-col overflow-hidden rounded-md border border-line bg-white">
      <div aria-hidden className="relative aspect-[4/3] bg-paper p-[12%]">
        <ProductArt kind={design.art} color={design.color} />
        <span
          className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
            approved ? "bg-ink text-white" : "bg-white text-orange ring-1 ring-orange/40"
          }`}
        >
          {approved ? "Ready to print" : "Draft"}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
        <h2 className="text-[16px] font-semibold">{design.name}</h2>
        <p className="mt-0.5 text-[14px] text-graphite">{design.product}</p>
        <p className="mt-0.5 text-[13px] text-graphite">
          {approved ? "Approved" : "Updated"} {formatDate(design.updated)}
          <span className="sr-only">, {approved ? "ready to print" : "draft"}</span>
        </p>
        <div className="mt-auto flex items-center gap-4 pt-5">
          {approved ? (
            <Link href={design.href} className={`${orangeButton} px-5 py-2.5 text-[14px]`}>
              Order prints
            </Link>
          ) : (
            <a href={changes} target="_blank" rel="noopener noreferrer" className={`${orangeButton} px-5 py-2.5 text-[14px]`}>
              Finish with us
            </a>
          )}
          <button
            type="button"
            onClick={() => onRemove(design.id)}
            aria-label={`Remove ${design.name}`}
            className={`rounded-sm text-[14px] font-semibold text-graphite underline underline-offset-4 hover:text-ink ${focus}`}
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export default function DesignsView({ account, whatsapp }: DesignsViewProps) {
  const session = useSession();
  // TODO: load and delete designs through the accounts backend; removals only last for this visit
  const [removed, setRemoved] = useState<string[]>([]);

  if (session === null) return <AccountSkeleton label="Loading your designs" />;
  if (!session)
    return <SignedOut what="your saved designs" reason="Your approved artwork is kept here so you can reprint it any time without sending it again." />;

  const designs = (session.email.toLowerCase() === account.email ? account.designs : []).filter((d) => !removed.includes(d.id));
  if (designs.length === 0) return <EmptyDesigns whatsapp={whatsapp} />;
  const drafts = designs.filter((d) => d.state === "draft").length;

  return (
    <>
      <h1 className="font-display text-[clamp(1.8rem,3vw,2.4rem)] font-semibold tracking-[-0.035em]">
        Saved designs <span className="text-graphite">({designs.length})</span>
      </h1>
      <p className="mt-2 max-w-[60ch] text-[15px] text-graphite">
        Reprint anything marked ready to print with the same artwork.
        {drafts > 0 && ` ${pluralise(drafts, "draft")} ${drafts === 1 ? "is" : "are"} still waiting on your go-ahead.`}
      </p>

      <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {designs.map((d) => (
          <DesignCard key={d.id} design={d} whatsapp={whatsapp} onRemove={(id) => setRemoved((r) => [...r, id])} />
        ))}
        <li>
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello EMFARSIS, I'd like to send you new artwork.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex h-full min-h-56 flex-col items-center justify-center rounded-md border-2 border-dashed border-line px-6 py-10 text-center transition-colors hover:border-cyan ${focus}`}
          >
            <span aria-hidden className="grid size-12 place-items-center rounded-full bg-cyan/15 text-[26px] leading-none text-cyan-ink">
              +
            </span>
            <span className="mt-4 text-[16px] font-semibold">Send us new artwork</span>
            <span className="mt-1 max-w-[28ch] text-[14px] text-graphite">Share a logo or file on WhatsApp and we&rsquo;ll set it up for print.</span>
          </a>
        </li>
      </ul>
    </>
  );
}
