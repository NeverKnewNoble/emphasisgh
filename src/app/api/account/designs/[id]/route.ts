import { notFound } from "@/app/api/_lib/errors";
import { handle, noContent } from "@/app/api/_lib/http";
import { isUuid } from "@/utils/api/catalog";
import { deleteOwnSavedDesign } from "@/db/queries/catalog-routes";

type Ctx = RouteContext<"/api/account/designs/[id]">;

/* DELETE /api/account/designs/[id]: 204; 404 when it isn't the viewer's */
export const DELETE = handle<Ctx, "user">("user", async (_req, ctx, viewer) => {
  const { id } = await ctx.params;
  if (!isUuid(id) || !(await deleteOwnSavedDesign(viewer.id, id))) throw notFound("That design");
  return noContent();
});
