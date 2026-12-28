import { listApplicationsPage } from "@/db/queries/content-routes";
import { applicationFilter } from "@/app/api/_lib/content";
import { toTrainingApplication } from "@/utils/api/content";
import { handle, paged, pageQuery, query } from "@/app/api/_lib/http";

/* Applications, newest first; ?courseId= &status= &limit= &offset= */
export const GET = handle("staff", async (req) => {
  const f = query(req, applicationFilter.extend(pageQuery.shape));
  const { rows, total } = await listApplicationsPage(f);
  return paged(rows.map(toTrainingApplication), { limit: f.limit, offset: f.offset, total });
});
