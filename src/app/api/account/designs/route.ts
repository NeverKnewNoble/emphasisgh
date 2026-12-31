import { handle } from "@/app/api/_lib/http";
import type { SavedDesign } from "@/types/account";
import { listSavedDesigns } from "@/db/queries/shopping";
import { hrefOf } from "@/utils/api/catalog";

/* GET /api/account/designs: SavedDesign[], newest first */
export const GET = handle("user", async (_req, _ctx, viewer): Promise<SavedDesign[]> => {
  const rows = await listSavedDesigns(viewer.id);
  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    product: d.product?.name ?? "",
    href: d.product ? hrefOf(d.product) : "/shop",
    art: d.product?.art ?? "logo",
    color: d.product?.color ?? undefined,
    updated: d.updatedAt.toISOString(),
    state: d.state,
  }));
});
