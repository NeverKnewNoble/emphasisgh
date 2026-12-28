import { handle } from "@/app/api/_lib/http";
import { getDeliveryOptions } from "@/app/api/_lib/catalog";

/* GET /api/delivery-options: { delivery: DeliveryOption[], rush: { rate, timing } } */
export const GET = handle("public", async () => getDeliveryOptions(), { skipViewer: true });
