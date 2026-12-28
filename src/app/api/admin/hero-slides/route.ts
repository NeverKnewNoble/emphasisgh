import { db } from "@/db";
import { insertHeroSlide, listHeroSlides } from "@/db/queries/content";
import { nextPosition } from "@/db/queries/content-routes";
import { heroSlides } from "@/db/schema";
import { heroSlideInput } from "@/app/api/_lib/content";
import { heroSlideRow } from "@/utils/api/content";
import { toHeroSlide } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { body, created, handle } from "@/app/api/_lib/http";

/* Every slide, hidden ones included */
export const GET = handle("staff", async () => (await listHeroSlides()).map(toHeroSlide));

export const POST = handle("staff", async (req) => {
  const input = await body(req, heroSlideInput);
  const slide = await db.transaction(async (tx) => {
    return insertHeroSlide({ ...heroSlideRow(input), position: await nextPosition(heroSlides, tx) }, tx);
  });
  invalidate(TAGS.site);
  return created(toHeroSlide(slide));
});
