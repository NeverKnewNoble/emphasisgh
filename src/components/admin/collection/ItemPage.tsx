"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useLoadedSiteContent } from "@/hooks/useSiteContent";
import type { SiteContent } from "@/types/home";
import { SITE_DEFAULTS, saveSiteContent } from "@/utils/siteContent";
import { focus } from "@/utils/ui";
import PageHeader from "../PageHeader";
import SaveBar from "../SaveBar";

/* The parts of the site content that are lists of items, each with an id */
export type ListKey = "training" | "promos" | "heroSlides" | "readyItems";

/* One list from the admin's saved content, or null until the browser has read it */
export function useSiteList<K extends ListKey>(key: K): SiteContent[K] | null {
  const content = useLoadedSiteContent();
  if (!content) return null;
  return content[key] ?? SITE_DEFAULTS[key];
}

/* Saves a whole list; returns an error message when the browser's storage is full */
export function saveList<K extends ListKey>(key: K, list: SiteContent[K]): string | null {
  try {
    saveSiteContent({ [key]: list } as Partial<SiteContent>);
    return null;
  } catch {
    return "Couldn't save: this browser's storage is full. Try fewer or smaller pictures.";
  }
}

/* Replaces the item with the same id, or adds it at the end */
export const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

interface ItemPageProps {
  back: { href: string; label: string };
  title: string;
  description?: string;
  actions?: ReactNode;
  dirty: boolean;
  message: string | null;
  onSubmit: (e: FormEvent) => void;
  onDiscard: () => void;
  /* leave out for new items and items that can't be deleted */
  onDelete?: () => void;
  noun: string;
  children: ReactNode;
}

/* The page of one item: back link, title, the item's fields, delete and a save bar */
export function ItemPage({ back, title, description, actions, dirty, message, onSubmit, onDiscard, onDelete, noun, children }: ItemPageProps) {
  const [asking, setAsking] = useState(false);
  return (
    <form noValidate onSubmit={onSubmit}>
      <PageHeader back={back} title={title} description={description} actions={actions} />
      {children}
      {onDelete && (
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-md border border-[#c8102e]/25 px-5 py-4 text-[15px]">
          {asking ? (
            <>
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
      <SaveBar dirty={dirty} message={message} onDiscard={onDiscard} />
    </form>
  );
}

/* Shown when an item's page is opened but the item is gone */
export function ItemMissing({ back, noun }: { back: { href: string; label: string }; noun: string }) {
  return (
    <>
      <PageHeader back={back} title={`This ${noun} wasn't found`} />
      <p className="text-[16px] text-graphite">
        It may have been deleted.{" "}
        <Link href={back.href} className={`font-semibold text-cyan-ink underline ${focus}`}>
          {back.label}
        </Link>
      </p>
    </>
  );
}

/* "Saved" note after a new item is added and its page opens */
export function AddedNote({ show, noun }: { show?: boolean; noun: string }) {
  if (!show) return null;
  return <p className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink">{noun[0].toUpperCase() + noun.slice(1)} added.</p>;
}
