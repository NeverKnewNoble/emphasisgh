/* Site settings: one row per key in site_settings, the value typed by key */
import type { SocialLink } from "@/types/home";
import type { ContactSettings, PhotoDefaults, PromoPage, ShopPage } from "@/types/site";

export interface SiteSettings {
  contact: ContactSettings;
  socials: SocialLink[];
  promo_page: PromoPage;
  /* the Shop page (/ready-made) banner */
  shop_page: ShopPage;
  photo_defaults: PhotoDefaults;
  rush_order: { rate: number; timing: string };
}
export type SettingKey = keyof SiteSettings;
