import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { CartLineInput, CartMergeResult, CartQuote, CartView } from "@/types/services";

export class CartService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/cart: re-priced; `dropped` lists lines removed because they can't be bought now */
  async get(): Promise<CartView> {
    try {
      return await this.api.get<CartView>("/api/cart");
    } catch (err) {
      throw errorManager.handle(err, "CartService.get");
    }
  }

  /* DELETE /api/cart → 204 */
  async clear(): Promise<void> {
    try {
      await this.api.delete("/api/cart");
    } catch (err) {
      throw errorManager.handle(err, "CartService.clear");
    }
  }

  /* POST /api/cart/items: 422 below the minimum quantity, sold out, unpublished */
  async addLine(line: CartLineInput): Promise<CartView> {
    try {
      return await this.api.post<CartView>("/api/cart/items", line);
    } catch (err) {
      throw errorManager.handle(err, "CartService.addLine");
    }
  }

  /* PATCH /api/cart/items/[id] { quantity } */
  async setQuantity(id: string, quantity: number): Promise<CartView> {
    try {
      return await this.api.patch<CartView>(`/api/cart/items/${seg(id)}`, { quantity });
    } catch (err) {
      throw errorManager.handle(err, "CartService.setQuantity");
    }
  }

  /* DELETE /api/cart/items/[id] → the cart */
  async removeLine(id: string): Promise<CartView> {
    try {
      return await this.api.delete<CartView>(`/api/cart/items/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "CartService.removeLine");
    }
  }

  /* POST /api/cart/merge { lines } once after sign-in; clear the device cart afterwards */
  async mergeFromDevice(lines: CartLineInput[]): Promise<CartMergeResult> {
    try {
      return await this.api.post<CartMergeResult>("/api/cart/merge", { lines });
    } catch (err) {
      throw errorManager.handle(err, "CartService.mergeFromDevice");
    }
  }

  /* POST /api/cart/quote (public): trusted prices for a guest cart / checkout summary */
  async quote(lines: CartLineInput[], signal?: AbortSignal): Promise<CartQuote> {
    try {
      return await this.api.post<CartQuote>("/api/cart/quote", { lines }, { signal });
    } catch (err) {
      throw errorManager.handle(err, "CartService.quote");
    }
  }
}
