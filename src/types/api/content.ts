import type { z } from "zod";
import type {
  APPLICATION_STATUSES,
  MESSAGE_STATUSES,
  heroSlideInput,
  promoCodeInput,
  promoDealInput,
  readyItemInput,
  readySectionInput,
  shopPageInput,
  trainingInput,
} from "@/app/api/_lib/content";
import type {
  contactMessages, deliveryOptions, promoCodes, readyItemSizes, readyItems, readySections, trainingApplications,
} from "@/db/schema";

/* Admin content route bodies (ready items, slides, promotions, codes, training, messages) and responses. */

export type ReadyItemInput = z.infer<typeof readyItemInput>;
export type ReadySectionInput = z.infer<typeof readySectionInput>;
export type ShopPageInput = z.infer<typeof shopPageInput>;
export type HeroSlideInput = z.infer<typeof heroSlideInput>;
export type PromoDealInput = z.infer<typeof promoDealInput>;
export type PromoCodeInput = z.infer<typeof promoCodeInput>;
export type TrainingInput = z.infer<typeof trainingInput>;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

/* rows the mappers in utils/api/content.ts take */
export type ReadyRow = typeof readyItems.$inferSelect & { sizes: (typeof readyItemSizes.$inferSelect)[] };
export type ReadySectionRow = typeof readySections.$inferSelect;
export type PromoCodeRow = typeof promoCodes.$inferSelect;
export type ApplicationRow = typeof trainingApplications.$inferSelect;
export type MessageRow = typeof contactMessages.$inferSelect;
export type DeliveryRow = typeof deliveryOptions.$inferSelect;

export interface PromoCode {
  id: string;
  code: string;
  description: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  maxUses?: number;
  usedCount: number;
  /* ISO date-times */
  startsAt?: string;
  endsAt?: string;
  active: boolean;
  createdAt: string;
}

export interface TrainingApplication {
  id: string;
  courseId?: string;
  courseTitle: string;
  name: string;
  phone: string;
  email?: string;
  level: string;
  message?: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}
