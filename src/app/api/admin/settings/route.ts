import { getSettings } from "@/db/queries/content";
import { SETTING_KEYS } from "@/app/api/_lib/content";
import { SETTING_DEFAULTS } from "@/utils/api/catalog";
import { handle } from "@/app/api/_lib/http";

/* Every SiteSettings key: the saved value, or the default when it has never been saved */
export const GET = handle("staff", async () => ({ ...SETTING_DEFAULTS, ...(await getSettings(SETTING_KEYS)) }));
