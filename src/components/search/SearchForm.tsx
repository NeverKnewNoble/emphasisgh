"use client";

import { useEffect, useRef, useState } from "react";
import type { SearchFormProps } from "@/types/navigation";
import SearchMatches, { panelHeading, PopularSearches, ProductRows } from "./SearchMatches";

/* What to look up while someone types. The server needs every word to match and only matches the start
   of words of 3+ letters, so unfinished short words at the end wait: "business ca" looks up "business". */
function searchTerm(text: string) {
  const words = text.trim().slice(0, 80).split(/\s+/);
  while (words.length && words[words.length - 1].replace(/[^a-z0-9]/gi, "").length < 3) words.pop();
  return words.join(" ");
}

/* The navbar's search box. A plain GET form to /search, so Enter works before scripts load.
   Clicking into it opens a panel of ordinary links: popular searches and a few products,
   then matching products once 3 letters are typed. */
export default function SearchForm({ className = "", id = "site-search", starters }: SearchFormProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = `${id}-panel`;
  const wanted = searchTerm(text);

  /* look up after a short pause in typing */
  useEffect(() => {
    const t = setTimeout(() => setTerm(wanted), 250);
    return () => clearTimeout(t);
  }, [wanted]);

  /* a tap outside doesn't always move focus on phones, so onBlur alone isn't enough */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !form.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const close = () => setOpen(false);
  const show = () => {
    setText(input.current?.value ?? ""); // may have been typed before scripts loaded
    setOpen(true);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault(); // browsers also empty a search box on Escape
      input.current?.focus(); // opens the panel, so close after it
      close();
    } else if (e.key === "ArrowDown" && e.target === input.current) {
      e.preventDefault();
      panel.current?.querySelector("a")?.focus();
    }
  };

  return (
    <form
      ref={form}
      role="search"
      action="/search"
      className={`relative ${className}`}
      onSubmit={close}
      onKeyDown={onKeyDown}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}
    >
      <label htmlFor={id} className="sr-only">
        Search products and services
      </label>
      <div className="group relative flex items-center rounded-full border border-line bg-paper transition-colors focus-within:border-ink focus-within:bg-white">
        <input
          ref={input}
          id={id}
          name="q"
          type="search"
          autoComplete="off"
          placeholder="Search business cards, banners, T-shirts…"
          aria-controls={open ? panelId : undefined}
          aria-describedby={`${id}-hint`}
          onFocus={show}
          onClick={show}
          onChange={(e) => {
            setText(e.target.value);
            if (e.target.value) setOpen(true);
          }}
          className="h-12 w-full rounded-full bg-transparent pl-5 pr-14 text-[15px] text-ink placeholder:text-graphite/80 outline-none"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-1.5 grid size-9 place-items-center rounded-full bg-ink text-white transition-colors hover:bg-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
        >
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </div>
      <p id={`${id}-hint`} hidden>
        Products show under the box. Press the down arrow to reach them.
      </p>

      {/* focusable by click only, so clicking its empty space doesn't count as leaving the form.
          data-search-panel: Navbar hides the category panels while this is on the page */}
      {open && (
        <div
          ref={panel}
          id={panelId}
          data-search-panel
          role="group"
          aria-label="Search suggestions"
          tabIndex={-1}
          className="@container absolute inset-x-0 top-full z-60 mt-2 max-h-[55svh] overflow-y-auto overscroll-contain rounded-md border border-line bg-white shadow-[0_18px_36px_-18px_rgba(17,17,17,0.4)] outline-none md:max-h-[min(36rem,calc(100svh-8rem))] md:min-w-96"
        >
          <div className="flex flex-col gap-4 p-4">
            {wanted ? (
              <SearchMatches term={term} onNavigate={close} />
            ) : (
              <>
                <PopularSearches onNavigate={close} />
                {starters.length > 0 && (
                  <div>
                    <p className={`mb-1 ${panelHeading}`}>Products</p>
                    <ProductRows items={starters} onNavigate={close} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
