import { ApiClient, apiClient, seg } from "../http/ApiClient";
import { errorManager } from "../http/errorManager";

/*
  Shared by ready items, hero slides and promotions: list, create, reorder, get, update, remove.
  Every list GET is a plain array (not paged); writes return the saved row; reorder and remove → 204.
*/
export class OrderedCollectionService<T, Input> {
  constructor(
    private readonly base: string, // e.g. "/api/admin/hero-slides"
    private readonly name: string, // e.g. "AdminHeroSlidesService", for error context
    protected readonly api: ApiClient = apiClient,
  ) {}

  /* GET {base}: every row, hidden/inactive included, in position order */
  async list(): Promise<T[]> {
    try {
      return await this.api.get<T[]>(this.base);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.list`);
    }
  }

  /* POST {base} → 201 */
  async create(input: Input): Promise<T> {
    try {
      return await this.api.post<T>(this.base, input);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.create`);
    }
  }

  /* PUT {base}/order { ids }: must list every row once, else 422 "the list has changed" */
  async reorder(ids: string[]): Promise<void> {
    try {
      await this.api.put<void>(`${this.base}/order`, { ids });
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.reorder`);
    }
  }

  /* GET {base}/[id] */
  async get(id: string): Promise<T> {
    try {
      return await this.api.get<T>(`${this.base}/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.get`);
    }
  }

  /* PATCH {base}/[id]: merged over the saved row and validated again; a field left out stays, null clears it */
  async update(id: string, patch: Partial<Input>): Promise<T> {
    try {
      return await this.api.patch<T>(`${this.base}/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.update`);
    }
  }

  /* DELETE {base}/[id] → 204 */
  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`${this.base}/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.remove`);
    }
  }
}
