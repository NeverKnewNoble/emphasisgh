import { handle } from "@/app/api/_lib/http";
import { listLiveReadySections } from "@/app/api/_lib/catalog";

/* GET /api/ready-sections: ReadySection[] (visible only, in shop order) */
export const GET = handle("public", async () => listLiveReadySections(), { skipViewer: true });
