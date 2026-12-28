import { handle } from "@/app/api/_lib/http";
import { getMenu } from "@/app/api/_lib/catalog";

/* GET /api/catalog/categories: CategoryMenuItem[] (category bar with groups and published items) */
export const GET = handle("public", async () => getMenu(), { skipViewer: true });
