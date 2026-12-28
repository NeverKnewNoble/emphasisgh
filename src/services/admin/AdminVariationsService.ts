import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminVariationSet, AdminVariationSetDetail, VariationInput } from "@/types/services";

export class AdminVariationsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/variations: with productCount and categories */
  async list(): Promise<AdminVariationSet[]> {
    try {
      return await this.api.get<AdminVariationSet[]>("/api/admin/variations");
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.list");
    }
  }

  /* POST /api/admin/variations → 201 */
  async create(input: VariationInput): Promise<AdminVariationSet> {
    try {
      return await this.api.post<AdminVariationSet>("/api/admin/variations", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.create");
    }
  }

  /* GET /api/admin/variations/[id] (a non-uuid id is a 404) */
  async get(id: string): Promise<AdminVariationSetDetail> {
    try {
      return await this.api.get<AdminVariationSetDetail>(`/api/admin/variations/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.get");
    }
  }

  /* PATCH /api/admin/variations/[id]: choices sent replace the old ones; 422 fields.key on a key clash */
  async update(id: string, patch: Partial<VariationInput>): Promise<AdminVariationSet> {
    try {
      return await this.api.patch<AdminVariationSet>(`/api/admin/variations/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.update");
    }
  }

  /* DELETE /api/admin/variations/[id] → 204; 409 while in use (fields.products lists the codes, comma-separated) */
  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/variations/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.remove");
    }
  }
}
