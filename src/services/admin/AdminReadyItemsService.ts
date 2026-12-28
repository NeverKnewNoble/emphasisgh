import type { ReadyItem } from "@/types/site";
import type { ApiClient } from "../http/ApiClient";
import type { ReadyItemInput } from "@/types/services";
import { OrderedCollectionService } from "./OrderedCollectionService";

/*
  /api/admin/ready-items. Rows come from the admin toReadyItem mapper: item and size `soldOut`
  are the switches exactly as saved (not derived from sizes). 409 { slug } when the web address is taken.
  On update, `sizes` (when sent) replace the list; sizes that carry their id are kept.
*/
export class AdminReadyItemsService extends OrderedCollectionService<ReadyItem, ReadyItemInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/ready-items", "AdminReadyItemsService", api);
  }
}
