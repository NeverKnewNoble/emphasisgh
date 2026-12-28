import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminProductDetail, AdminProductEditorData, AdminProductFilter, BulkAction, Paged, ProductInput } from "@/types/services";
import type { AdminProduct } from "@/types/admin";

export class AdminProductsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/products?category=&status=&q=&limit=&offset= */
  async list(filter: AdminProductFilter = {}): Promise<Paged<AdminProduct>> {
    try {
      return await this.api.paged<AdminProduct>("/api/admin/products", { query: { ...filter } });
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.list");
    }
  }

  /* POST /api/admin/products → 201; 409 slug taken, 422 bad tiers / variation ids */
  async create(input: ProductInput): Promise<AdminProductDetail> {
    try {
      return await this.api.post<AdminProductDetail>("/api/admin/products", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.create");
    }
  }

  /* POST /api/admin/products/bulk { action, codes } → { changed } */
  async bulk(action: BulkAction, codes: string[]): Promise<{ changed: number }> {
    try {
      return await this.api.post<{ changed: number }>("/api/admin/products/bulk", { action, codes });
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.bulk");
    }
  }

  /* GET /api/admin/products/[code] → { product, categories, variations }: everything the editor needs */
  async get(code: string): Promise<AdminProductEditorData> {
    try {
      return await this.api.get<AdminProductEditorData>(`/api/admin/products/${seg(code)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.get");
    }
  }

  /* PATCH /api/admin/products/[code] → the product */
  async update(code: string, patch: Partial<ProductInput>): Promise<AdminProductDetail> {
    try {
      return await this.api.patch<AdminProductDetail>(`/api/admin/products/${seg(code)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.update");
    }
  }

  /* DELETE /api/admin/products/[code] → 204 */
  async remove(code: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/products/${seg(code)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.remove");
    }
  }
}
