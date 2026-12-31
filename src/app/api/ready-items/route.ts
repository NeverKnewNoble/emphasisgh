import { z } from "zod";
import { handle, query } from "@/app/api/_lib/http";
import { listLiveReadyItems, listLiveReadySections } from "@/app/api/_lib/catalog";

const readyQuery = z.object({
  tag: z.string().trim().max(80).optional(),
  /* a Shop page section's web address, e.g. "t-shirts" */
  section: z.string().trim().max(100).optional(),
  featured: z
    .enum(["true", "false", "1", "0"])
    .transform((v) => v === "true" || v === "1")
    .optional(),
});

/* GET /api/ready-items?tag=&section=&featured=: ReadyItem[] (active only); an unknown or hidden section lists none */
export const GET = handle("public", async (req) => {
  const { tag, section, featured } = query(req, readyQuery);
  const want = tag?.toLowerCase();
  const sectionId = section ? ((await listLiveReadySections()).find((s) => s.slug === section)?.id ?? null) : undefined;
  return (await listLiveReadyItems()).filter(
    (i) =>
      (!want || i.tag?.trim().toLowerCase() === want) &&
      (sectionId === undefined || i.sectionId === sectionId) &&
      (featured === undefined || i.featured === featured),
  );
}, { skipViewer: true });
