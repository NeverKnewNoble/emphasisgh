import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";
import type { AdminCategoryDetail, CategoryInput } from "@/types/services";

export class AdminCategoriesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/categories: menu order, with product counts per section */
  async list(): Promise<AdminCategoryDetail[]> {
    try {
      return await this.api.get<AdminCategoryDetail[]>("/api/admin/categories");
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.list");
    }
  }

  /* POST /api/admin/categories → 201; 409 fields.name / fields.slug */
  async create(input: CategoryInput): Promise<AdminCategoryDetail> {
    try {
      return await this.api.post<AdminCategoryDetail>("/api/admin/categories", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.create");
    }
  }

  /* PUT /api/admin/categories/order { slugs } → 204; 422 fields.slugs if some no longer exist */
  async reorder(slugs: string[]): Promise<void> {
    try {
      await this.api.put("/api/admin/categories/order", { slugs });
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.reorder");
    }
  }

  /* GET /api/admin/categories/[slug] */
  async get(slug: string): Promise<AdminCategoryDetail> {
    try {
      return await this.api.get<AdminCategoryDetail>(`/api/admin/categories/${seg(slug)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.get");
    }
  }

  /* PATCH /api/admin/categories/[slug]: sections sent replace the list (synced by slug) */
  async update(slug: string, patch: Partial<CategoryInput>): Promise<AdminCategoryDetail> {
    try {
      return await this.api.patch<AdminCategoryDetail>(`/api/admin/categories/${seg(slug)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.update");
    }
  }

  /* DELETE /api/admin/categories/[slug] { moveProductsTo? } → 204; 409 fields.moveProductsTo if products remain */
  async remove(slug: string, moveProductsTo?: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/categories/${seg(slug)}`, { moveProductsTo });
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.remove");
    }
  }
}
