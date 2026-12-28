/* Response and option types for the storefront services (src/services/*Service.ts). */
import type { DeliveryOption, Product } from "@/types/product";
import type { CartView, SiteSettings } from "./api";

/* GET /api/catalog/products/[category]/[item] response */
export type ProductPage = Product & { images: string[] };

/* GET /api/delivery-options response */
export interface DeliveryOptions {
  delivery: DeliveryOption[];
  rush: SiteSettings["rush_order"];
}

/* POST /api/cart/merge response: the cart plus the device lines that couldn't be added */
export type CartMergeResult = CartView & { problems: { index: number; message: string }[] };

/* checkoutService.waitForPayment options */
export interface WaitForPaymentOptions {
  /* guests must send the phone on the order */
  phone?: string;
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/* uploadService.uploadFile options */
export interface UploadOptions {
  onProgress?: (percentage: number) => void;
  signal?: AbortSignal;
}
