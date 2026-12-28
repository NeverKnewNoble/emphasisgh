import { handle } from "@/app/api/_lib/http";
import { getSiteContent } from "@/app/api/_lib/catalog";

/* GET /api/site: SiteContent (types/home.ts), what useSiteContent() returns */
export const GET = handle("public", async () => getSiteContent(), { skipViewer: true });
