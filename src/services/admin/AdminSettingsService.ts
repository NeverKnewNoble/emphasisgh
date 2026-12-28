import type { DeliveryOption } from "@/types/product";
import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminDeliveryOption, DeliveryOptionInput, SettingKey, SiteSettings } from "@/types/services";

export class AdminSettingsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/settings: every key, defaults filled in */
  async getAll(): Promise<SiteSettings> {
    try {
      return await this.api.get<SiteSettings>("/api/admin/settings");
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.getAll");
    }
  }

  /* PUT /api/admin/settings/[key] (body: the bare value): validated per key; returns the saved value; 404 for an unknown key */
  async save<K extends SettingKey>(key: K, value: SiteSettings[K]): Promise<SiteSettings[K]> {
    try {
      return await this.api.put<SiteSettings[K]>(`/api/admin/settings/${seg(key)}`, value);
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.save");
    }
  }

  /* DELETE /api/admin/settings/[key]: the "Reset" button; returns the default (200, not 204) */
  async reset<K extends SettingKey>(key: K): Promise<SiteSettings[K]> {
    try {
      return await this.api.delete<SiteSettings[K]>(`/api/admin/settings/${seg(key)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.reset");
    }
  }

  /* GET /api/admin/delivery-options: every option, active or not */
  async listDeliveryOptions(): Promise<AdminDeliveryOption[]> {
    try {
      return await this.api.get<AdminDeliveryOption[]>("/api/admin/delivery-options");
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.listDeliveryOptions");
    }
  }

  /* PATCH /api/admin/delivery-options/[id] { label?, timing?, fee?, active? }; id is pickup | accra | outside */
  async updateDeliveryOption(id: DeliveryOption["id"], patch: DeliveryOptionInput): Promise<AdminDeliveryOption> {
    try {
      return await this.api.patch<AdminDeliveryOption>(`/api/admin/delivery-options/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.updateDeliveryOption");
    }
  }
}
