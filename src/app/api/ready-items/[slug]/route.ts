import { notFound } from "@/app/api/_lib/errors";
import { handle } from "@/app/api/_lib/http";
import { getLiveReadyItem } from "@/app/api/_lib/catalog";

type Ctx = RouteContext<"/api/ready-items/[slug]">;

/* GET /api/ready-items/[slug]: ReadyItem; 404 when missing or inactive */
export const GET = handle<Ctx, "public">("public", async (_req, ctx) => {
  const { slug } = await ctx.params;
  const item = await getLiveReadyItem(slug);
  if (!item) throw notFound("That item");
  return item;
}, { skipViewer: true });
