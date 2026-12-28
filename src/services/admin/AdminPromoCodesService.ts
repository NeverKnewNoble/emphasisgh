import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { PromoCode, PromoCodeInput } from "@/types/services";

export class AdminPromoCodesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/promo-codes: plain array */
  async list(): Promise<PromoCode[]> {
    try {
      return await this.api.get<PromoCode[]>("/api/admin/promo-codes");
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.list");
    }
  }

  /* POST /api/admin/promo-codes → 201; codes are stored upper-case; 409 { code } if it exists */
  async create(input: PromoCodeInput): Promise<PromoCode> {
    try {
      return await this.api.post<PromoCode>("/api/admin/promo-codes", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.create");
    }
  }

  /* PATCH /api/admin/promo-codes/[id]: merged over the saved code; 409 { code } if another code has it */
  async update(id: string, patch: Partial<PromoCodeInput>): Promise<PromoCode> {
    try {
      return await this.api.patch<PromoCode>(`/api/admin/promo-codes/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.update");
    }
  }

  /* DELETE /api/admin/promo-codes/[id] → 204; orders keep their copy of the code */
  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/promo-codes/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.remove");
    }
  }
}
