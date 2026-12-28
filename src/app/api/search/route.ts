import { z } from "zod";
import { handle, query } from "@/app/api/_lib/http";
import { search } from "@/app/api/_lib/catalog";

const searchQuery = z.object({
  q: z.string().trim().max(200).default(""),
  category: z.string().trim().max(80).optional(),
  /* unknown values fall back to "best", as readSearchQuery() does */
  sort: z.enum(["best", "price-low", "price-high"]).catch("best").default("best"),
});

/* GET /api/search?q=&category=&sort=: SearchOutcome */
export const GET = handle("public", async (req) => search(query(req, searchQuery)), { skipViewer: true });
