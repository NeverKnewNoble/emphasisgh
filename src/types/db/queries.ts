/* Filter and parameter types taken by the query functions in src/db/queries */
import type {
  contactMessages, deliveryOptions, heroSlides, orders, promoDeals, readyItems, readySections, trainingApplications, trainingCourses,
} from "@/db/schema";
import type { OrderStatusValue, PaymentStatusValue } from "./rows";

/* ---------- catalog.ts ---------- */

export interface ProductFilter {
  categoryId?: string;
  status?: "published" | "draft";
  q?: string;
  limit?: number;
  offset?: number;
}

/* ---------- admin-catalog-routes.ts ---------- */

export interface AdminProductFilter {
  categoryId?: string;
  status?: "published" | "draft";
  q?: string;
}

/* ---------- checkout.ts ---------- */

export type DeliveryOptionId = (typeof deliveryOptions.$inferSelect)["id"];

/* ---------- orders.ts ---------- */

export interface AdminOrderFilter {
  status?: (typeof orders.$inferSelect)["status"][];
  paymentStatus?: (typeof orders.$inferSelect)["paymentStatus"];
  /* order number, customer name or phone */
  q?: string;
  from?: Date;
  to?: Date;
  limit?: number;
  offset?: number;
}

/* ---------- orders-routes.ts ---------- */

export interface OrderListFilter {
  status?: OrderStatusValue[];
  /* several, so "unpaid" can mean pending or failed */
  paymentStatus?: PaymentStatusValue[];
  /* order number, customer name or phone */
  q?: string;
  from?: Date;
  /* exclusive */
  to?: Date;
}

/* ---------- content-routes.ts ---------- */

/* tables with a position column, ordered by hand in the admin */
export type Positioned = typeof heroSlides | typeof promoDeals | typeof trainingCourses | typeof readyItems | typeof readySections;
export type ApplicationStatus = (typeof trainingApplications.$inferSelect)["status"];
export type MessageStatus = (typeof contactMessages.$inferSelect)["status"];
