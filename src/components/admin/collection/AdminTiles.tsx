"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { adminIconButton } from "@/utils/adminUi";
import { focus } from "@/utils/ui";
import Switch from "../Switch";

/* What one tile shows */
export interface TileContent {
  /* picture area: a photo, drawing or coloured panel */
  media: ReactNode;
  title: string;
  /* short lines under the title, e.g. price and dates */
  lines?: ReactNode[];
  /* tag over the picture, e.g. "Sold out" or "30% off" */
  badge?: { label: string; tone: "ink" | "orange" | "cyan" };
  /* faded when hidden from the site */
  dimmed?: boolean;
}

export interface TileGridProps<T> {
  items: T[];
  getKey: (item: T) => string;
  /* page that opens when the tile is selected; leave undefined for tiles with no details */
  href: (item: T) => string | undefined;
  render: (item: T, index: number) => TileContent;
  /* on/off switch on each tile, saved straight away */
  toggle?: { label: string; checked: (item: T) => boolean; onChange: (item: T, on: boolean) => void };
  onMove: (from: number, to: number) => void;
  onDelete?: (item: T) => void;
  canDelete?: (item: T) => boolean;
  /* dashed "add" tiles at the end of the grid */
  addTiles: { label: string; href: string }[];
  /* name for one item in labels, e.g. "course" */
  noun: string;
  /* picture shape, e.g. "4 / 3" or "1 / 1" */
  mediaRatio?: string;
}

function DeleteControl({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" className={adminIconButton} onClick={() => setAsking(true)} aria-label={`Delete ${name}`}>
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        </svg>
      </button>
    );
  return (
    <span className="inline-flex items-center gap-2 text-[14px]">
      <span className="text-graphite">Delete?</span>
      <button type="button" onClick={onDelete} className={`rounded-sm font-semibold text-[#c8102e] hover:underline ${focus}`}>
        Yes<span className="sr-only">, delete {name}</span>
      </button>
      <button type="button" onClick={() => setAsking(false)} autoFocus className={`rounded-sm font-semibold hover:underline ${focus}`}>
        No
      </button>
    </span>
  );
}

/* A grid of tiles, one per item; selecting a tile opens the item's own page */
export function TileGrid<T>({ items, getKey, href, render, toggle, onMove, onDelete, canDelete, addTiles, noun, mediaRatio = "4 / 3" }: TileGridProps<T>) {
  return (
    <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {items.map((item, i) => {
        const t = render(item, i);
        const link = href(item);
        const name = t.title || `this ${noun}`;
        return (
          <li
            key={getKey(item)}
            className={`group relative flex flex-col overflow-hidden rounded-md bg-white ring-1 ring-line transition-shadow hover:shadow-[0_10px_30px_-18px_rgba(17,17,17,0.45)] ${t.dimmed ? "opacity-70" : ""}`}
          >
            <div className="relative overflow-hidden bg-paper" style={{ aspectRatio: mediaRatio }}>
              {t.media}
              {t.badge && (
                <span
                  className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[13px] font-bold text-white ${
                    t.badge.tone === "orange" ? "bg-orange" : t.badge.tone === "cyan" ? "bg-cyan-ink" : "bg-ink"
                  }`}
                >
                  {t.badge.label}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col px-4 pt-3.5 pb-1">
              <h2 className="text-[17px] leading-snug font-semibold">
                {link ? (
                  /* the link covers the whole tile; the controls below sit above it */
                  <Link href={link} className={`after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4 ${focus}`}>
                    {t.title || `Untitled ${noun}`}
                  </Link>
                ) : (
                  t.title
                )}
              </h2>
              {t.lines?.filter(Boolean).map((line, j) => (
                <p key={j} className="mt-0.5 text-[15px] text-graphite">
                  {line}
                </p>
              ))}
            </div>
            <div className="relative z-10 mt-2 flex flex-wrap items-center gap-2 border-t border-line px-3 py-2">
              {toggle && (
                <label className="mr-auto flex items-center gap-2 pl-1 text-[14px] font-semibold">
                  <Switch checked={toggle.checked(item)} onChange={(on) => toggle.onChange(item, on)} label={`${toggle.label}: ${name}`} />
                  <span className={toggle.checked(item) ? "" : "text-graphite"}>{toggle.label}</span>
                </label>
              )}
              <div className="ml-auto flex items-center">
                <button type="button" className={adminIconButton} disabled={i === 0} onClick={() => onMove(i, i - 1)} aria-label={`Move ${name} earlier`}>
                  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m15 6-6 6 6 6" />
                  </svg>
                </button>
                <button type="button" className={adminIconButton} disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)} aria-label={`Move ${name} later`}>
                  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
                {onDelete && (canDelete?.(item) ?? true) && <DeleteControl name={name} onDelete={() => onDelete(item)} />}
              </div>
            </div>
          </li>
        );
      })}
      {addTiles.map((a) => (
        <li key={a.href}>
          <Link
            href={a.href}
            className={`flex h-full min-h-56 flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-line text-[16px] font-semibold text-graphite transition-colors hover:border-cyan hover:text-ink ${focus}`}
          >
            <span aria-hidden className="text-[28px] leading-none">+</span>
            {a.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* Empty picture area for items with no photo: a coloured panel with a short label */
export function TileFallback({ label, tone = "cyan" }: { label: string; tone?: "cyan" | "ink" | "orange" }) {
  const bg = tone === "ink" ? "bg-ink" : tone === "orange" ? "bg-orange" : "bg-cyan";
  return (
    <div className={`flex h-full w-full items-end p-4 ${bg}`}>
      <span className="line-clamp-3 font-display text-[22px] leading-tight font-bold text-white">{label}</span>
    </div>
  );
}

/* Large "+ Add …" button for the top of a tiles page, easy to spot and to tap */
export function AddButton({ href, label, variant = "primary" }: { href: string; label: string; variant?: "primary" | "secondary" }) {
  const look =
    variant === "primary"
      ? "bg-cyan-ink text-white hover:bg-ink"
      : "border-2 border-cyan-ink bg-white text-cyan-ink hover:bg-cyan/10";
  return (
    <Link href={href} className={`inline-flex min-h-13 items-center gap-2.5 rounded-full px-6 text-[17px] font-bold transition-colors ${look} ${focus}`}>
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
      {label}
    </Link>
  );
}
