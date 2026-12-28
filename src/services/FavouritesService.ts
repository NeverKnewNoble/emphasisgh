import type { FavouriteItem } from "@/types/favourites";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";

export class FavouritesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/account/favourites */
  async list(): Promise<FavouriteItem[]> {
    try {
      return await this.api.get<FavouriteItem[]>("/api/account/favourites");
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.list");
    }
  }

  /* POST /api/account/favourites { productId }: adding twice is fine */
  async add(productId: string): Promise<FavouriteItem> {
    try {
      return await this.api.post<FavouriteItem>("/api/account/favourites", { productId });
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.add");
    }
  }

  /* DELETE /api/account/favourites/[productId] → 204 */
  async remove(productId: string): Promise<void> {
    try {
      await this.api.delete(`/api/account/favourites/${seg(productId)}`);
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.remove");
    }
  }

  /* POST /api/account/favourites/merge { ids } after sign-in; returns the merged list */
  async mergeFromDevice(ids: string[]): Promise<FavouriteItem[]> {
    try {
      return await this.api.post<FavouriteItem[]>("/api/account/favourites/merge", { ids });
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.mergeFromDevice");
    }
  }
}
