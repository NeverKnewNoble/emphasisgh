"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useCollectionWrites } from "@/hooks/useAdminContent";
import { heroSlidesCollection } from "@/queries/admin";
import { adminHeroSlidesService } from "@/services";
import type { HeroSlide } from "@/types/home";
import { move } from "@/utils/adminUi";
import { slideKindLabel, slideName, slidePicture } from "@/utils/slides";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import { AddButton, TileFallback, TileGrid } from "../collection/AdminTiles";
import { QueryErrorNote } from "../collection/ItemPage";
import PageHeader from "../PageHeader";
import TileGridSkeleton from "@/components/skeleton/admin/TileGridSkeleton";
import EmptyAdminBanners from "@/components/empty-state/admin/EmptyAdminBanners";
import { pluralise } from "@/utils/format";

/* the banner's shape on a computer, as in the banner editor */
const BANNER_RATIO = "1440 / 416";

/* The admin Home page: one tile per hero slide, in the order they play */
export default function SlidesList() {
  const { data: slides, error } = useQuery(heroSlidesCollection.list());
  const writes = useCollectionWrites(
    heroSlidesCollection.keys,
    adminHeroSlidesService,
  );
  if (error && !slides) return <QueryErrorNote error={error} />;
  if (!slides)
    return <TileGridSkeleton label="Loading banners" mediaRatio={BANNER_RATIO} />;

  /* each write says in a toast once it is saved, or why it wasn't; hiding offers Undo */
  const viewHome = { label: "View on home page", onClick: () => window.open("/", "_blank", "noopener") };
  const setShown = (s: HeroSlide, on: boolean) =>
    writes.toggle.mutate(
      { id: s.id, patch: { hidden: !on } },
      {
        onSuccess: () =>
          notify.success(on ? "Showing on the home page" : "Hidden from the home page", { description: slideName(s), undo: () => setShown(s, !on) }),
        onError: (err) => notify.error(err, { title: `Couldn’t ${on ? "show" : "hide"} the banner`, retry: () => setShown(s, on) }),
      },
    );
  const saveOrder = (ids: string[]) =>
    writes.reorder.mutate(ids, {
      onSuccess: () => notify.success("Order saved", { description: "The banners play in this order now.", action: viewHome }),
      onError: (err) => notify.error(err, { title: "Couldn’t save the order", retry: () => saveOrder(ids) }),
    });
  /* no Undo: the server deletes the banner's pictures from storage with it */
  const remove = (s: HeroSlide) =>
    writes.remove.mutate(s.id, {
      onSuccess: () => notify.success("Banner deleted", { description: slideName(s) }),
      onError: (err) => notify.error(err, { title: "Couldn’t delete the banner", retry: () => remove(s) }),
    });
  const visible = slides.filter((s) => !s.hidden).length;

  return (
    <>
      <PageHeader
        title="Home page"
        description="The banners at the top of the home page. They play in this order; select a banner to change its pictures."
        actions={
          <>
            <Link
              href="/"
              target="_blank"
              className={`${textLink} self-center`}
            >
              View the home page
            </Link>
            <AddButton href="/admin/home-page/new" label="Add a banner" />
          </>
        }
      />
      {!slides.length ? (
        <EmptyAdminBanners />
      ) : (
        <>
          {!visible && (
            <p
              role="note"
              className="mb-4 rounded-md bg-orange/10 px-4 py-3 text-[16px] font-semibold text-ink"
            >
              Every banner is hidden, so the top of the home page says “Banners
              coming soon”. Show a banner, or add a new one.
            </p>
          )}
          <p className="mb-4 text-[15px] text-graphite">
            {pluralise(slides.length, "banner")}, {visible} showing. A banner is
            a picture you design with its own words on it: 1920 × 500 pixels for
            computers, and an optional square one, 1080 × 1080 pixels, for
            phones.
          </p>

          <TileGrid
            items={slides}
            noun="banner"
            mediaRatio={BANNER_RATIO}
            getKey={(s) => s.id}
            href={(s) => `/admin/home-page/${s.id}`}
            render={(s, i) => {
              const { fit, position, fill } = slidePicture(s.style, "wide");
              return {
                media: s.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- picture uploaded by the admin
                  <img
                    src={s.image}
                    alt=""
                    className="h-full w-full"
                    style={{ objectFit: fit, objectPosition: position, backgroundColor: fill }}
                  />
                ) : (
                  <TileFallback label="No picture yet" tone="ink" />
                ),
                title: `${i + 1}. ${slideName(s)}`,
                lines: [slideKindLabel(s), s.href ? `Links to ${s.href}` : null],
                badge: s.hidden ? { label: "Hidden", tone: "ink" } : undefined,
                dimmed: s.hidden,
              };
            }}
            toggle={{
              label: "Show",
              checked: (s) => !s.hidden,
              onChange: setShown,
            }}
            onMove={(from, to) => saveOrder(move(slides, from, to).map((x) => x.id))}
            onDelete={remove}
            addTiles={[{ label: "Add a banner", href: "/admin/home-page/new" }]}
          />
        </>
      )}
    </>
  );
}
