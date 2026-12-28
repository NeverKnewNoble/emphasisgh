import { ApiClient, apiClient } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminDashboardSummary } from "@/types/services";

export class AdminDashboardService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/dashboard */
  async getSummary(): Promise<AdminDashboardSummary> {
    try {
      return await this.api.get<AdminDashboardSummary>("/api/admin/dashboard");
    } catch (err) {
      throw errorManager.handle(err, "AdminDashboardService.getSummary");
    }
  }
}
