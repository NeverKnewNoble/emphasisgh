"use client";

import { useState } from "react";
import { errorManager } from "@/services";
import type { AddedNoteProps, ItemPageProps, QueryErrorNoteProps } from "@/types/admin";
import { focus } from "@/utils/ui";
import PageHeader from "../PageHeader";
import SaveBar from "../SaveBar";

/* The page of one item: back link, title, the item's fields, delete and a save bar */
export function ItemPage({ back, title, description, actions, dirty, message, onSubmit, onDiscard, onDelete, noun, busy, children }: ItemPageProps) {
  const [asking, setAsking] = useState(false);
  return (
    <form noValidate onSubmit={onSubmit}>
      <PageHeader back={back} title={title} description={description} actions={actions} />
      {children}
      {onDelete && (
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-md border border-[#c8102e]/25 px-5 py-4 text-[15px]">
          {asking ? (
            <>
              {/* no Undo: a deleted item's pictures are removed from storage too */}
              <span className="font-semibold">Delete this {noun}? This can&apos;t be undone.</span>
              <button type="button" onClick={onDelete} className={`rounded-full bg-[#c8102e] px-4 py-1.5 font-semibold text-white ${focus}`}>
                Delete
              </button>
              <button type="button" onClick={() => setAsking(false)} autoFocus className={`rounded-sm px-2 font-semibold hover:underline ${focus}`}>
                Keep it
              </button>
            </>
          ) : (
            <>
              <span className="text-graphite">No longer needed?</span>
              <button type="button" onClick={() => setAsking(true)} className={`rounded-sm font-semibold text-[#c8102e] hover:underline ${focus}`}>
                Delete this {noun}
              </button>
            </>
          )}
        </div>
      )}
      <SaveBar dirty={dirty} message={message} onDiscard={onDiscard} busy={busy} />
    </form>
  );
}

/* "Saved" note after a new item is added and its page opens */
export function AddedNote({ show, noun }: AddedNoteProps) {
  if (!show) return null;
  return <p className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink">{noun[0].toUpperCase() + noun.slice(1)} added.</p>;
}

/* A list or item that couldn't be loaded */
export function QueryErrorNote({ error }: QueryErrorNoteProps) {
  return (
    <p role="alert" className="rounded-md bg-[#c8102e]/5 px-4 py-3 text-[16px] font-semibold text-[#c8102e]">
      {errorManager.message(error)}
    </p>
  );
}
