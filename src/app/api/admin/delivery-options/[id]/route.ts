import { findDeliveryOption, updateDeliveryOption } from "@/db/queries/checkout";
import type { DeliveryOptionId } from "@/types/db";
import { deliveryOptionInput } from "@/app/api/_lib/content";
import { toDeliveryOption } from "@/utils/api/content";
import { invalidate, TAGS } from "@/app/api/_lib/cache";
import { notFound } from "@/app/api/_lib/errors";
import { body, handle } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/delivery-options/[id]">;

const IDS: DeliveryOptionId[] = ["pickup", "accra", "outside"];

/* { label?, timing?, fee?, active? } */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const { id } = await ctx.params;
  if (!IDS.includes(id as DeliveryOptionId)) throw notFound("That delivery option");
  const input = await body(req, deliveryOptionInput);
  const changed = Object.values(input).some((v) => v !== undefined);
  const row = changed
    ? (await updateDeliveryOption(id as DeliveryOptionId, input))[0]
    : await findDeliveryOption(id as DeliveryOptionId);
  if (!row) throw notFound("That delivery option");
  if (changed) invalidate(TAGS.delivery);
  return toDeliveryOption(row);
});
