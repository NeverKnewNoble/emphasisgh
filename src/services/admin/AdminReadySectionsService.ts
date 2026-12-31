import type { ReadySection } from "@/types/site";
import type { ApiClient } from "../http/ApiClient";
import type { ReadySectionInput } from "@/types/services";
import { OrderedCollectionService } from "./OrderedCollectionService";

/*
  /api/admin/ready-sections: the Shop page tiles (e.g. "T-shirts" under "Clothing").
  409 { slug } when the web address is taken. Deleting a section keeps its products (they lose the section).
*/
export class AdminReadySectionsService extends OrderedCollectionService<ReadySection, ReadySectionInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/ready-sections", "AdminReadySectionsService", api);
  }
}
