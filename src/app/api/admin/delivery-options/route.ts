import { listDeliveryOptions } from "@/db/queries/checkout";
import { toDeliveryOption } from "@/utils/api/content";
import { handle } from "@/app/api/_lib/http";

/* Every delivery option, active or not */
export const GET = handle("staff", async () => (await listDeliveryOptions({ activeOnly: false })).map(toDeliveryOption));
