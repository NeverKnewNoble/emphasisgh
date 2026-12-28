import type { CategoryMenuItem } from "@/types/navigation";
import type { SearchOutcome } from "@/types/search";
import type { ReadyItem } from "@/types/site";
import type { SiteContent } from "@/types/home";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { DeliveryOptions, ProductPage, SearchParams } from "@/types/services";

export class CatalogService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/catalog/categories */
  async getMenu(): Promise<CategoryMenuItem[]> {
    try {
      return await this.api.get<CategoryMenuItem[]>("/api/catalog/categories");
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getMenu");
    }
  }

  /* GET /api/catalog/products/[category]/[item]: 404 for drafts and hidden categories */
  async getProduct(category: string, item: string): Promise<ProductPage> {
    try {
      return await this.api.get<ProductPage>(`/api/catalog/products/${seg(category)}/${seg(item)}`);
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getProduct");
    }
  }

  /* GET /api/search?q=&category=&sort=: pass an AbortSignal to cancel stale keystrokes */
  async search(params: SearchParams, signal?: AbortSignal): Promise<SearchOutcome> {
    try {
      return await this.api.get<SearchOutcome>("/api/search", { query: { ...params }, signal });
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.search");
    }
  }

  /* GET /api/ready-items?tag=&featured= */
  async listReadyItems(filter: { tag?: string; featured?: boolean } = {}): Promise<ReadyItem[]> {
    try {
      return await this.api.get<ReadyItem[]>("/api/ready-items", { query: filter });
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.listReadyItems");
    }
  }

  /* GET /api/ready-items/[slug] */
  async getReadyItem(slug: string): Promise<ReadyItem> {
    try {
      return await this.api.get<ReadyItem>(`/api/ready-items/${seg(slug)}`);
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getReadyItem");
    }
  }

  /* GET /api/site: what useSiteContent() returns */
  async getSiteContent(): Promise<SiteContent> {
    try {
      return await this.api.get<SiteContent>("/api/site");
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getSiteContent");
    }
  }

  /* GET /api/delivery-options → { delivery, rush } */
  async getDeliveryOptions(): Promise<DeliveryOptions> {
    try {
      return await this.api.get<DeliveryOptions>("/api/delivery-options");
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getDeliveryOptions");
    }
  }
}
