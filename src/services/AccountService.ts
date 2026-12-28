import type { SavedDesign } from "@/types/account";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { CustomerOrder, DeleteAccountInput, ProfileInput, PublicUser } from "@/types/services";

export class AccountService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/account/profile */
  async getProfile(): Promise<PublicUser> {
    try {
      return await this.api.get<PublicUser>("/api/account/profile");
    } catch (err) {
      throw errorManager.handle(err, "AccountService.getProfile");
    }
  }

  /* PATCH /api/account/profile: null or "" clears phone/business/address; 409 fields.email/phone */
  async updateProfile(input: ProfileInput): Promise<PublicUser> {
    try {
      return await this.api.patch<PublicUser>("/api/account/profile", input);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.updateProfile");
    }
  }

  /* DELETE /api/account/profile { password } → 204, cookie cleared */
  async deleteAccount(input: DeleteAccountInput): Promise<void> {
    try {
      await this.api.delete("/api/account/profile", input);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.deleteAccount");
    }
  }

  /* GET /api/account/orders */
  async listOrders(): Promise<CustomerOrder[]> {
    try {
      return await this.api.get<CustomerOrder[]>("/api/account/orders");
    } catch (err) {
      throw errorManager.handle(err, "AccountService.listOrders");
    }
  }

  /* GET /api/account/orders/[number]: 404 unless it's the shopper's */
  async getOrder(number: string): Promise<CustomerOrder> {
    try {
      return await this.api.get<CustomerOrder>(`/api/account/orders/${seg(number)}`);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.getOrder");
    }
  }

  /* GET /api/account/designs */
  async listDesigns(): Promise<SavedDesign[]> {
    try {
      return await this.api.get<SavedDesign[]>("/api/account/designs");
    } catch (err) {
      throw errorManager.handle(err, "AccountService.listDesigns");
    }
  }

  /* DELETE /api/account/designs/[id] → 204 */
  async removeDesign(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/account/designs/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.removeDesign");
    }
  }
}
