import type { PromoDeal, PromoPage } from "@/types/site";
import type { ApiClient } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { PromoDealInput, PromoPageInput } from "@/types/services";
import { OrderedCollectionService } from "./OrderedCollectionService";

/* /api/admin/promotions: the deals, plus the /sale page setting (promo_page) */
export class AdminPromotionsService extends OrderedCollectionService<PromoDeal, PromoDealInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/promotions", "AdminPromotionsService", api);
  }

  /* GET /api/admin/promotions/page: the saved value, or the default */
  async getPage(): Promise<PromoPage> {
    try {
      return await this.api.get<PromoPage>("/api/admin/promotions/page");
    } catch (err) {
      throw errorManager.handle(err, "AdminPromotionsService.getPage");
    }
  }

  /* PUT /api/admin/promotions/page { title, intro, endsOn }: returns what was saved */
  async savePage(page: PromoPageInput): Promise<PromoPage> {
    try {
      return await this.api.put<PromoPage>("/api/admin/promotions/page", page);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromotionsService.savePage");
    }
  }
}
