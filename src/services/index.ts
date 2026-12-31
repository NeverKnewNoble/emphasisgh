/*
  Browser-side API services (docs/03-api-services.md). Import from "@/services" in Client
  Components only; Server Components read the database directly.
*/
export { ApiClient, apiClient, seg } from "./http/ApiClient";
export { ApiError, isApiError } from "./http/ApiError";
export { errorManager } from "./http/errorManager";

/* every request/response type lives in src/types/services; re-exported so `@/services` is one import */
export type * from "@/types/services";

/* the classes, for tests or a custom ApiClient */
export { AuthService } from "./AuthService";
export { AccountService } from "./AccountService";
export { FavouritesService } from "./FavouritesService";
export { CartService } from "./CartService";
export { CatalogService } from "./CatalogService";
export { CheckoutService } from "./CheckoutService";
export { UploadService } from "./UploadService";
export { FormsService } from "./FormsService";
export { OrderedCollectionService } from "./admin/OrderedCollectionService";
export { AdminDashboardService } from "./admin/AdminDashboardService";
export { AdminOrdersService } from "./admin/AdminOrdersService";
export { AdminProductsService } from "./admin/AdminProductsService";
export { AdminCategoriesService } from "./admin/AdminCategoriesService";
export { AdminProductTypesService } from "./admin/AdminProductTypesService";
export { AdminVariationsService } from "./admin/AdminVariationsService";
export { AdminReadyItemsService } from "./admin/AdminReadyItemsService";
export { AdminReadySectionsService } from "./admin/AdminReadySectionsService";
export { AdminHeroSlidesService } from "./admin/AdminHeroSlidesService";
export { AdminPromotionsService } from "./admin/AdminPromotionsService";
export { AdminPromoCodesService } from "./admin/AdminPromoCodesService";
export { AdminTrainingService } from "./admin/AdminTrainingService";
export { AdminMessagesService } from "./admin/AdminMessagesService";
export { AdminSettingsService } from "./admin/AdminSettingsService";
export { AdminStaffService } from "./admin/AdminStaffService";

import { AuthService } from "./AuthService";
import { AccountService } from "./AccountService";
import { FavouritesService } from "./FavouritesService";
import { CartService } from "./CartService";
import { CatalogService } from "./CatalogService";
import { CheckoutService } from "./CheckoutService";
import { UploadService } from "./UploadService";
import { FormsService } from "./FormsService";
import { AdminDashboardService } from "./admin/AdminDashboardService";
import { AdminOrdersService } from "./admin/AdminOrdersService";
import { AdminProductsService } from "./admin/AdminProductsService";
import { AdminCategoriesService } from "./admin/AdminCategoriesService";
import { AdminProductTypesService } from "./admin/AdminProductTypesService";
import { AdminVariationsService } from "./admin/AdminVariationsService";
import { AdminReadyItemsService } from "./admin/AdminReadyItemsService";
import { AdminReadySectionsService } from "./admin/AdminReadySectionsService";
import { AdminHeroSlidesService } from "./admin/AdminHeroSlidesService";
import { AdminPromotionsService } from "./admin/AdminPromotionsService";
import { AdminPromoCodesService } from "./admin/AdminPromoCodesService";
import { AdminTrainingService } from "./admin/AdminTrainingService";
import { AdminMessagesService } from "./admin/AdminMessagesService";
import { AdminSettingsService } from "./admin/AdminSettingsService";
import { AdminStaffService } from "./admin/AdminStaffService";

/* storefront */
export const authService = new AuthService();
export const accountService = new AccountService();
export const favouritesService = new FavouritesService();
export const cartService = new CartService();
export const catalogService = new CatalogService();
export const checkoutService = new CheckoutService();
export const uploadService = new UploadService();
export const formsService = new FormsService();

/* admin (staff session; staff accounts need the owner) */
export const adminDashboardService = new AdminDashboardService();
export const adminOrdersService = new AdminOrdersService();
export const adminProductsService = new AdminProductsService();
export const adminCategoriesService = new AdminCategoriesService();
export const adminProductTypesService = new AdminProductTypesService();
export const adminVariationsService = new AdminVariationsService();
export const adminReadyItemsService = new AdminReadyItemsService();
export const adminReadySectionsService = new AdminReadySectionsService();
export const adminHeroSlidesService = new AdminHeroSlidesService();
export const adminPromotionsService = new AdminPromotionsService();
export const adminPromoCodesService = new AdminPromoCodesService();
export const adminTrainingService = new AdminTrainingService();
export const adminMessagesService = new AdminMessagesService();
export const adminSettingsService = new AdminSettingsService();
export const adminStaffService = new AdminStaffService();
