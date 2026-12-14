"use client";

import type { SaveBarProps } from "@/types/admin";
import { ghostButton, primaryButton } from "@/utils/ui";

/* Sticky bar under an editor: save, discard unsaved edits, or go back to the original content */
export default function SaveBar({ dirty, message, onDiscard, onReset }: SaveBarProps) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-8 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-5 py-4 backdrop-blur lg:-mx-10 lg:px-10">
      <button type="submit" className={`${primaryButton} disabled:opacity-40`} disabled={!dirty}>
        Save changes
      </button>
      {dirty && (
        <button type="button" onClick={onDiscard} className={ghostButton}>
          Discard
        </button>
      )}
      <p role="status" className="text-[14px] font-semibold text-cyan-ink">
        {message}
      </p>
      {onReset && (
        <button type="button" onClick={onReset} className="ml-auto rounded-sm text-[14px] font-semibold text-graphite underline-offset-4 hover:text-ink hover:underline">
          Restore the original content
        </button>
      )}
    </div>
  );
}

/* Placeholder while the saved content is read */
export function EditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <div className="h-10 w-64 rounded-md bg-white ring-1 ring-line" />
      <div className="h-56 animate-pulse rounded-md bg-white ring-1 ring-line motion-reduce:animate-none" />
      <div className="h-56 rounded-md bg-white ring-1 ring-line" />
    </div>
  );
}
