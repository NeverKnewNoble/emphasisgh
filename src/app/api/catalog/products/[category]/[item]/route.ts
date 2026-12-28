import { notFound } from "@/app/api/_lib/errors";
import { handle } from "@/app/api/_lib/http";
import { getProductPage } from "@/app/api/_lib/catalog";

type Ctx = RouteContext<"/api/catalog/products/[category]/[item]">;

/* GET /api/catalog/products/[category]/[item]: Product; 404 for drafts and hidden categories */
export const GET = handle<Ctx, "public">("public", async (_req, ctx) => {
  const { category, item } = await ctx.params;
  const product = await getProductPage(category, item);
  if (!product) throw notFound("That product");
  return product;
}, { skipViewer: true });
