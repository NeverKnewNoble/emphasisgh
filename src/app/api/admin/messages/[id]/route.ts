import { setContactMessageStatus } from "@/db/queries/content-routes";
import { isUuid, messageStatusInput } from "@/app/api/_lib/content";
import { toContactMessage } from "@/utils/api/content";
import { notFound } from "@/app/api/_lib/errors";
import { body, handle } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/messages/[id]">;

/* { status: "new" | "replied" | "closed" } */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const { id } = await ctx.params;
  const { status } = await body(req, messageStatusInput);
  const row = isUuid(id) ? await setContactMessageStatus(id, status) : undefined;
  if (!row) throw notFound("That message");
  return toContactMessage(row);
});
