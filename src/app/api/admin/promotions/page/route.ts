import { getSetting, putSetting } from "@/db/queries/content";
import { settingSchemas } from "@/app/api/_lib/content";
import { SETTING_DEFAULTS } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { body, handle } from "@/app/api/_lib/http";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";

/* The /sale page title, intro and end date (the promo_page setting) */
export const GET = handle("staff", async () => (await getSetting("promo_page")) ?? SETTING_DEFAULTS.promo_page);

export const PUT = handle<unknown, "staff">("staff", async (req, _ctx, viewer) => {
  const page = await body(req, settingSchemas.promo_page);
  const before = await getSetting("promo_page");
  await putSetting("promo_page", page, viewer.id);
  invalidate(TAGS.site);
  await releasePictures(droppedPictures([before?.image], [page.image])); // the banner picture this save replaced
  return page;
});
