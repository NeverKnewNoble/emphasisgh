"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DesignsSkeleton from "@/components/skeleton/account/DesignsSkeleton";
import EmptyDesigns from "@/components/empty-state/EmptyDesigns";
import SignedOut from "@/components/empty-state/SignedOut";
import ProductArt from "@/components/products/ProductArt";
import { useSession } from "@/hooks/useSession";
import { accountKeys, accountQueries } from "@/queries/account";
import { accountService, errorManager } from "@/services";
import type { DesignCardProps, DesignsViewProps, SavedDesign } from "@/types/account";
import { formatDate, pluralise } from "@/utils/format";
import { canRetry } from "@/utils/retry";
import { notify } from "@/utils/toast";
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

export default function DesignsView({ whatsapp }: DesignsViewProps) {
  const { user, isPending } = useSession();
  const queryClient = useQueryClient();
  const query = useQuery(accountQueries.designs(!!user));

  /* the card goes at once; it comes back if the server refuses.
     No "Undo" on the toast: there's no call to bring a removed design back. */
  const remove = useMutation({
    mutationFn: (id: string) => accountService.removeDesign(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: accountKeys.designs });
      const previous = queryClient.getQueryData<SavedDesign[]>(accountKeys.designs);
      queryClient.setQueryData<SavedDesign[]>(accountKeys.designs, (list) => list?.filter((d) => d.id !== id));
      return { previous, name: previous?.find((d) => d.id === id)?.name };
    },
    onSuccess: (_data, _id, context) => {
      notify.success("Design removed", { description: context?.name ? `“${context.name}” is no longer in your saved designs.` : undefined });
    },
    onError: (err, id, context) => {
      if (context?.previous) queryClient.setQueryData(accountKeys.designs, context.previous);
      notify.error(err, {
        title: context?.name ? `Couldn’t remove “${context.name}”` : "Couldn’t remove the design",
        retry: canRetry(err) ? () => remove.mutate(id) : undefined,
      });
    },
  });

  if (isPending) return <DesignsSkeleton />;
  if (!user)
    return <SignedOut what="your saved designs" reason="Your approved artwork is kept here so you can reprint it any time without sending it again." />;
  if (query.isPending) return <DesignsSkeleton />;
  if (query.isError)
    return (
      <p role="alert" className="text-[16px] text-graphite">
        {errorManager.message(query.error)}
      </p>
    );

  const designs = query.data;
  if (designs.length === 0) return <EmptyDesigns whatsapp={whatsapp} />;
  const drafts = designs.filter((d) => d.state === "draft").length;

  return (
    <>
      <h1 className="font-display text-[clamp(1.53rem,2.55vw,2.04rem)] font-semibold tracking-[-0.02em]">
        Saved designs <span className="text-graphite">({designs.length})</span>
      </h1>
      <p className="mt-2 max-w-[60ch] text-[15px] text-graphite">
        Reprint anything marked ready to print with the same artwork.
        {drafts > 0 && ` ${pluralise(drafts, "draft")} ${drafts === 1 ? "is" : "are"} still waiting on your go-ahead.`}
      </p>
      {remove.isError && (
        <p role="alert" className="mt-3 text-[15px] font-semibold text-orange">
          {errorManager.message(remove.error)}
        </p>
      )}

      <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {designs.map((d) => (
          <DesignCard key={d.id} design={d} whatsapp={whatsapp} onRemove={(id) => remove.mutate(id)} />
        ))}
        <li>
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello EMFARSIS, I'd like to send you new artwork.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex h-full min-h-56 flex-col items-center justify-center rounded-md border-2 border-dashed border-line px-6 py-10 text-center transition-colors hover:border-cyan ${focus}`}
          >
            <span aria-hidden className="grid size-12 place-items-center rounded-full bg-cyan/15 text-[24px] leading-none text-cyan-ink">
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
