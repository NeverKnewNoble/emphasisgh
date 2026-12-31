import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminProductType } from "@/types/admin";
import type { ProductTypeInput, ProductTypePatch } from "@/types/services";

/*
  /api/admin/product-types: the menu items inside a category's sections (e.g. "Backdrop banners").
  409 fields.slug when the web address is taken; DELETE is refused (409) while it still has products.
*/
export class AdminProductTypesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET ?category= → in order; every category when left out */
  async list(categorySlug?: string): Promise<AdminProductType[]> {
    try {
      const q = categorySlug ? `?category=${encodeURIComponent(categorySlug)}` : "";
      return await this.api.get<AdminProductType[]>(`/api/admin/product-types${q}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductTypesService.list");
    }
  }

  /* POST → 201, added at the end */
  async create(input: ProductTypeInput): Promise<AdminProductType> {
    try {
      return await this.api.post<AdminProductType>("/api/admin/product-types", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductTypesService.create");
    }
  }

  /* PATCH [id]: a new section moves its products with it; picture null removes it */
  async update(id: string, patch: ProductTypePatch): Promise<AdminProductType> {
    try {
      return await this.api.patch<AdminProductType>(`/api/admin/product-types/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductTypesService.update");
    }
  }

  /* DELETE [id] → 204; only when it has no products */
  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/product-types/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductTypesService.remove");
    }
  }

  /* PUT /order { ids }: one section's items in their new order */
  async reorder(ids: string[]): Promise<void> {
    try {
      await this.api.put("/api/admin/product-types/order", { ids });
    } catch (err) {
      throw errorManager.handle(err, "AdminProductTypesService.reorder");
    }
  }
}
