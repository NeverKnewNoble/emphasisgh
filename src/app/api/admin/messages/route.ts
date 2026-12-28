import { listMessagesPage } from "@/db/queries/content-routes";
import { messageFilter } from "@/app/api/_lib/content";
import { toContactMessage } from "@/utils/api/content";
import { handle, paged, pageQuery, query } from "@/app/api/_lib/http";

/* Contact form messages, newest first; ?status= &limit= &offset= */
export const GET = handle("staff", async (req) => {
  const f = query(req, messageFilter.extend(pageQuery.shape));
  const { rows, total } = await listMessagesPage(f);
  return paged(rows.map(toContactMessage), { limit: f.limit, offset: f.offset, total });
});
