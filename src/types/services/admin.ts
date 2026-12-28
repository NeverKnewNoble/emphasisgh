/* Response and filter types for the admin services (src/services/admin). */
import type { AdminCategoryOption, AdminOrderStatus } from "@/types/admin";
import type { DeliveryOption } from "@/types/product";
import type { AdminOrderDto, AdminProductDetail, AdminVariationSet, ApplicationStatus, MessageStatus } from "./api";

/* GET /api/admin/dashboard: the route maps every order through toAdminOrder, so both lists are AdminOrderDto[] */
export interface AdminDashboardSummary {
  /* open orders (up to 200) plus the latest five, newest first, no duplicates */
  orders: AdminOrderDto[];
  productCount: number;
  draftCount: number;
  categoryCount: number;
  byStatus: Record<AdminOrderStatus, number>;
  openOrders: number;
  newOrders: number;
  awaitingPayment: number;
  revenueThisWeek: number;
  /* ISO date-time: Monday 00:00 in Accra */
  weekStart: string;
  latestOrders: AdminOrderDto[];
}

/* GET /api/admin/products/[code] returns the product plus the editor's select options */
export interface AdminProductEditorData {
  product: AdminProductDetail;
  categories: AdminCategoryOption[];
  variations: AdminVariationSet[];
}

/* GET /api/admin/variations/[id]: the set (with usage) plus the products using it */
export type AdminVariationSetDetail = AdminVariationSet & { products: { code: string; name: string }[] };

/* what the admin delivery-options routes return */
export type AdminDeliveryOption = DeliveryOption & { active: boolean };

export interface TrainingApplicationFilter {
  courseId?: string;
  status?: ApplicationStatus;
  limit?: number;
  offset?: number;
}

export interface MessageFilter {
  status?: MessageStatus;
  limit?: number;
  offset?: number;
}
