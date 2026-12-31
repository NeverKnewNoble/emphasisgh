import type { ZodType } from "zod";
import type { SettingKey, SiteSettings } from "@/types/db";
import { deleteSetting, getSetting, putSetting } from "@/db/queries/content";
import { isSettingKey, settingSchemas } from "@/app/api/_lib/content";
import { SETTING_DEFAULTS } from "@/utils/api/catalog";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { notFound } from "@/app/api/_lib/errors";
import { body, handle } from "@/app/api/_lib/http";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";

type Ctx = RouteContext<"/api/admin/settings/[key]">;

const keyOf = async (ctx: Ctx): Promise<SettingKey> => {
  const { key } = await ctx.params;
  if (!isSettingKey(key)) throw notFound("That setting");
  return key;
};

/* rush_order is also read by checkout */
const invalidateFor = (key: SettingKey) => (key === "rush_order" ? invalidate(TAGS.site, TAGS.delivery) : invalidate(TAGS.site));

/* the value was parsed with settingSchemas[key], so it is that key's type */
async function save<K extends SettingKey>(key: K, value: SiteSettings[SettingKey], by: string) {
  await putSetting(key, value as SiteSettings[K], by);
  return value;
}

/* promo_page holds the /sale banner picture and shop_page the Shop page one: the saved one, so a change can free the old picture */
const pictureOf = async (key: SettingKey) =>
  key === "promo_page" ? (await getSetting("promo_page"))?.image : key === "shop_page" ? (await getSetting("shop_page"))?.image : undefined;

/* The value for that key, checked with its own schema; returns what was saved */
export const PUT = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const key = await keyOf(ctx);
  const before = await pictureOf(key);
  const value = await save(key, await body(req, settingSchemas[key] as ZodType<SiteSettings[SettingKey]>), viewer.id);
  invalidateFor(key);
  if (key === "promo_page" || key === "shop_page")
    await releasePictures(droppedPictures([before], [(value as SiteSettings["promo_page"] | SiteSettings["shop_page"]).image]));
  return value;
});

/* "Reset": forget the saved value and return the default */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const key = await keyOf(ctx);
  const before = await pictureOf(key);
  await deleteSetting(key);
  invalidateFor(key);
  await releasePictures([before]);
  return SETTING_DEFAULTS[key];
});
