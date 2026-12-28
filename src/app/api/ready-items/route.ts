import { z } from "zod";
import { handle, query } from "@/app/api/_lib/http";
import { listLiveReadyItems } from "@/app/api/_lib/catalog";

const readyQuery = z.object({
  tag: z.string().trim().max(80).optional(),
  featured: z
    .enum(["true", "false", "1", "0"])
    .transform((v) => v === "true" || v === "1")
    .optional(),
});

/* GET /api/ready-items?tag=&featured=: ReadyItem[] (active only) */
export const GET = handle("public", async (req) => {
  const { tag, featured } = query(req, readyQuery);
  const want = tag?.toLowerCase();
  return (await listLiveReadyItems()).filter(
    (i) => (!want || i.tag?.trim().toLowerCase() === want) && (featured === undefined || i.featured === featured),
  );
}, { skipViewer: true });
