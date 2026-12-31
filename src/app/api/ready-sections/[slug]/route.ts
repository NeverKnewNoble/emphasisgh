import { notFound } from "@/app/api/_lib/errors";
import { handle } from "@/app/api/_lib/http";
import { getLiveReadySection, listLiveReadyItems } from "@/app/api/_lib/catalog";

type Ctx = RouteContext<"/api/ready-sections/[slug]">;

/* GET /api/ready-sections/[slug]: { section: ReadySection, items: ReadyItem[] }; 404 when missing or hidden */
export const GET = handle<Ctx, "public">("public", async (_req, ctx) => {
  const { slug } = await ctx.params;
  const section = await getLiveReadySection(slug);
  if (!section) throw notFound("That section");
  const items = (await listLiveReadyItems()).filter((i) => i.sectionId === section.id);
  return { section, items };
}, { skipViewer: true });
