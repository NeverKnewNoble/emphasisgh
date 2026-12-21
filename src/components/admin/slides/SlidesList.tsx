"use client";

import Link from "next/link";
import { useState } from "react";
import ProductArt from "@/components/products/ProductArt";
import type { HeroSlide } from "@/types/home";
import { move } from "@/utils/adminUi";
import { textLink } from "@/utils/ui";
import { AddButton, TileFallback, TileGrid } from "../collection/AdminTiles";
import { saveList, useSiteList } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import { EditorSkeleton } from "../SaveBar";
import { ACCENT_BG, slideKindLabel, slideName } from "./slideUtils";

/* The admin Home page: one tile per hero slide, in the order they play */
export default function SlidesList() {
  const slides = useSiteList("heroSlides");
  const [message, setMessage] = useState<string | null>(null);
  if (!slides) return <EditorSkeleton />;

  const save = (next: HeroSlide[], note: string) => setMessage(saveList("heroSlides", next) ?? note);
  const visible = slides.filter((s) => !s.hidden).length;

  return (
    <>
      <PageHeader
        title="Home page"
        description="The slide banner at the top of the home page. Slides play in this order; select one to see and edit it."
        actions={
          <>
            <Link href="/" target="_blank" className={`${textLink} self-center`}>
              View the home page
            </Link>
            <AddButton href="/admin/home-page/new?kind=image" label="Add a picture slide" />
            <AddButton href="/admin/home-page/new?kind=banner" label="Add a text slide" variant="secondary" />
          </>
        }
      />
      <p role="status" className="mb-4 rounded-md bg-cyan/10 px-4 py-3 text-[16px] font-semibold text-cyan-ink empty:hidden">
        {message}
      </p>
      <p className="mb-4 text-[15px] text-graphite">
        {slides.length} slides, {visible} showing. A picture slide is just your design, with no text added on top. A text slide has a title, words and
        a button next to a picture.
      </p>

      <TileGrid
        items={slides}
        noun="slide"
        mediaRatio="16 / 7"
        getKey={(s) => s.id}
        /* the shirt showcase has no details to edit: it can only be moved or hidden */
        href={(s) => (s.kind === "showcase" ? undefined : `/admin/home-page/${s.id}`)}
        render={(s, i) => ({
          media:
            s.kind === "image" ? (
              s.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
                <img src={s.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <TileFallback label="No picture yet" tone="ink" />
              )
            ) : s.kind === "banner" ? (
              s.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
                <img src={s.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className={`grid h-full w-full grid-cols-[1.3fr_1fr] items-center gap-2 p-4 ${ACCENT_BG[s.accent]}`}>
                  <span className="line-clamp-3 font-display text-[19px] leading-tight font-bold text-white">{s.title || "New slide"}</span>
                  {s.art && (
                    <span className="h-full">
                      <ProductArt kind={s.art} color={s.color} />
                    </span>
                  )}
                </div>
              )
            ) : (
              <TileFallback label="Try your logo on a shirt" tone="ink" />
            ),
          title: `${i + 1}. ${slideName(s)}`,
          lines: [slideKindLabel(s), s.kind === "showcase" ? "Set by the developer: move or hide it here." : null],
          badge: s.hidden ? { label: "Hidden", tone: "ink" } : undefined,
          dimmed: s.hidden,
        })}
        toggle={{
          label: "Show",
          checked: (s) => !s.hidden,
          onChange: (s, on) => {
            const next = slides.map((x) => (x.id === s.id ? ({ ...x, hidden: !on } as HeroSlide) : x));
            if (!next.some((x) => !x.hidden)) return setMessage("Keep at least one slide showing.");
            save(next, `${slideName(s)} is ${on ? "showing" : "hidden"}.`);
          },
        }}
        onMove={(from, to) => save(move(slides, from, to), "Order saved.")}
        canDelete={(s) => s.kind !== "showcase"}
        onDelete={(s) => {
          const next = slides.filter((x) => x.id !== s.id);
          if (!next.some((x) => !x.hidden)) return setMessage("Keep at least one slide showing.");
          save(next, `${slideName(s)} deleted.`);
        }}
        addTiles={[
          { label: "Add a picture slide", href: "/admin/home-page/new?kind=image" },
          { label: "Add a text slide", href: "/admin/home-page/new?kind=banner" },
        ]}
      />
    </>
  );
}
