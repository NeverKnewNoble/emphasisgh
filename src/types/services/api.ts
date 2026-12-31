import type { z } from "zod";

/* request bodies, straight from the routes' schemas */
import type {
  changePasswordInput, deleteAccountInput, forgotInput, profileInput, resetInput,
  signInInput, signUpInput, staffInviteInput, staffSignInInput, staffUpdateInput,
} from "@/app/api/_lib/auth";
import type { cartLineInput } from "@/app/api/_lib/cart";
import type { categoryInput, productInput, productTypeInput, productTypePatch, variationInput } from "@/app/api/_lib/admin-catalog";
import type {
  contactInput, deliveryOptionInput, heroSlideInput, promoCodeInput, promoDealInput, promoPageInput,
  readyItemInput, readySectionInput, shopPageInput, trainingApplicationInput, trainingInput, APPLICATION_STATUSES, MESSAGE_STATUSES,
} from "@/app/api/_lib/content";
import type { uploadRequestInput } from "@/app/api/_lib/uploads";

export type SignUpInput = z.input<typeof signUpInput>;
export type SignInInput = z.input<typeof signInInput>;
export type StaffSignInInput = z.input<typeof staffSignInInput>;
export type ForgotPasswordInput = z.input<typeof forgotInput>;
export type ResetPasswordInput = z.input<typeof resetInput>;
export type ChangePasswordInput = z.input<typeof changePasswordInput>;
export type ProfileInput = z.input<typeof profileInput>;
export type DeleteAccountInput = z.input<typeof deleteAccountInput>;
/* POST /api/auth/google: the page to open after Google signs them in */
export interface GoogleSignInInput {
  next?: string;
}
export type StaffInviteInput = z.input<typeof staffInviteInput>;
export type StaffUpdateInput = z.input<typeof staffUpdateInput>;

export type CartLineInput = z.input<typeof cartLineInput>;

export type ProductInput = z.input<typeof productInput>;
export type CategoryInput = z.input<typeof categoryInput>;
export type VariationInput = z.input<typeof variationInput>;
export type ProductTypeInput = z.input<typeof productTypeInput>;
export type ProductTypePatch = z.input<typeof productTypePatch>;

export type ReadyItemInput = z.input<typeof readyItemInput>;
export type ReadySectionInput = z.input<typeof readySectionInput>;
export type ShopPageInput = z.input<typeof shopPageInput>;
export type HeroSlideInput = z.input<typeof heroSlideInput>;
export type PromoDealInput = z.input<typeof promoDealInput>;
export type PromoPageInput = z.input<typeof promoPageInput>;
export type PromoCodeInput = z.input<typeof promoCodeInput>;
export type TrainingInput = z.input<typeof trainingInput>;
export type TrainingApplicationInput = z.input<typeof trainingApplicationInput>;
export type ContactInput = z.input<typeof contactInput>;
export type DeliveryOptionInput = z.input<typeof deliveryOptionInput>;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export type { UploadKind } from "@/types/api/uploads";
export type UploadRequest = z.input<typeof uploadRequestInput>;

/* response shapes the _lib helpers define */
export type { PublicUser, StaffAccount } from "@/types/api/auth";
export type { CartView, CartProblem } from "@/types/api/cart";
export type { AdminCategoryDetail, AdminProductDetail, AdminVariationSet } from "@/types/api/admin-catalog";
export type { ContactMessage, PromoCode, TrainingApplication } from "@/types/api/content";
export type { AdminOrderDto, CustomerOrder } from "@/types/api/orders";
export type { SettingKey, SiteSettings } from "@/types/db";

/* ---- bodies validated inline in a route.ts (not exported), written out here ---- */

/* POST /api/checkout */
export interface CheckoutInput {
  lines?: CartLineInput[];
  buyNow?: boolean;
  customer: { name: string; phone: string; email?: string; business?: string };
  delivery: { method: "pickup" | "accra" | "outside"; street?: string; city?: string; gps?: string; landmark?: string };
  rush: boolean;
  payment: "momo" | "card" | "cash"; // cash only with pickup; momo/card need an email
  promoCode?: string;
  notes?: string;
}

export interface PaymentStart {
  reference: string;
  authorizationUrl: string;
}

export interface PlaceOrderResult {
  order: import("@/types/checkout").PlacedOrder;
  payment: PaymentStart | null;
  /* set when the order was saved but Paystack couldn't start; retry with checkoutService.payOrder */
  paymentError?: string;
}

export interface PromoCheck {
  code: string;
  discount: number;
  label: string;
}

export interface OrderStatusResult {
  number: string;
  status: string;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
}

export interface CartQuote {
  lines: import("@/types/cart").CartLine[];
  subtotal: number;
  problems: { index: number; message: string }[];
}

export type SearchSort = "best" | "price-low" | "price-high";
export interface SearchParams {
  q: string;
  category?: string;
  sort?: SearchSort;
}

/* POST /api/uploads (step 1) */
export interface UploadStart {
  uploadId: string;
  pathname: string;
  access: "public" | "private";
  contentType: string;
  handleUploadUrl: string;
  clientPayload: string;
  multipart: boolean;
  expiresIn: number;
}
export interface UploadedFile {
  id: string;
  url: string;
}

/* admin orders */
export type AdminOrderStatusValue = "new" | "proof" | "printing" | "ready" | "completed" | "cancelled";
export interface AdminOrderFilter {
  status?: AdminOrderStatusValue[] | "open" | "all";
  payment?: "pending" | "paid" | "failed" | "refunded" | "unpaid" | "all";
  q?: string;
  from?: string; // ISO date
  to?: string; // ISO date, whole day included
  limit?: number;
  offset?: number;
}
export interface ManualPaymentInput {
  method: "momo" | "card" | "cash";
  amount?: number; // defaults to the order total
  reference?: string; // e.g. the MoMo transaction id
  status?: "paid" | "refunded";
}
export interface PaymentLink extends PaymentStart {
  whatsappUrl: string;
}

/* the dashboard response type is AdminDashboardSummary in admin/AdminDashboardService.ts */

export interface AdminProductFilter {
  category?: string;
  status?: "published" | "draft";
  q?: string;
  limit?: number;
  offset?: number;
}
export type BulkAction = "publish" | "unpublish" | "delete";
