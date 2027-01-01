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

/* The pictures in a setting's value, so a change can free the old ones: promo_page holds the /sale banner
   and the home page block picture, shop_page the Shop page banner; the other settings have none */
const picturesOf = (key: SettingKey, value: SiteSettings[SettingKey] | undefined) => {
  if (key === "promo_page") {
    const page = value as SiteSettings["promo_page"] | undefined;
    return [page?.image, page?.blockImage];
  }
  return key === "shop_page" ? [(value as SiteSettings["shop_page"] | undefined)?.image] : [];
};

/* The value for that key, checked with its own schema; returns what was saved */
export const PUT = handle<Ctx, "staff">("staff", async (req, ctx, viewer) => {
  const key = await keyOf(ctx);
  const before = await getSetting(key);
  const value = await save(key, await body(req, settingSchemas[key] as ZodType<SiteSettings[SettingKey]>), viewer.id);
  invalidateFor(key);
  await releasePictures(droppedPictures(picturesOf(key, before), picturesOf(key, value))); // replaced or removed
  return value;
});

/* "Reset": forget the saved value and return the default */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const key = await keyOf(ctx);
  const before = await getSetting(key);
  await deleteSetting(key);
  invalidateFor(key);
  await releasePictures(picturesOf(key, before));
  return SETTING_DEFAULTS[key];
});
