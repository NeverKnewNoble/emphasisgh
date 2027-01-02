# EmphasisGH: API services (`src/services`)

> **Authentication moved to Better Auth (December 2026).** Sign-in, sessions, password hashing and reset
> tokens are now handled by Better Auth (`src/app/api/_lib/betterAuth.ts`), not by our own code. Where this
> document says otherwise, the code wins:
> - `users` lost `password_hash` and `email_verified_at`; it gained `email_verified` and `image`.
> - Passwords (still Argon2id) live in the new `accounts` table (`provider_id = 'credential'`); Google sign-ins add a `google` row.
> - `sessions` holds Better Auth's token; the cookie is `emf.session_token`, signed with `BETTER_AUTH_SECRET`.
> - `password_reset_tokens` was replaced by Better Auth's `verifications` table (reset and staff-invite links).
> - Migrations `0002_better_auth` (copies the old hashes over) and `0003_drop_old_auth`.


These are the browser-side classes that call the API routes in [02-api-routes.md](02-api-routes.md). Components never call `fetch("/api/…")` themselves. They call a service method, such as `cartService.addLine(line)`, and wrap the call in `try/catch`.

**Status: built** in `src/services` (26 files, imported from `@/services`).

> **Where the types live now:** every type is in `src/types`, so the service files hold only classes.
> - Section 5's `types.ts` is now `src/types/services/api.ts`.
> - The `ApiClient` and `ApiError` types (`Query`, `Paged`, `ApiErrorCode` and so on) are in `src/types/services/http.ts`.
> - The types that sat next to each service are in `src/types/services/storefront.ts` and `admin.ts`.
> - Import them from `@/types/services`; `@/services` re-exports them too. Every method was checked against its route. Where the code differs from the snippets below, the code is right:

- **`adminProductsService.get(code)`** returns `AdminProductEditorData`, which is `{ product, categories, variations }`, the shape the route sends. It is not a bare `AdminProductDetail`. Create and update do return `AdminProductDetail`.
- **`adminDashboardService.getSummary()`** returns `AdminDashboardSummary`, defined in `admin/AdminDashboardService.ts`. Both `orders` and `latestOrders` are `AdminOrderDto[]`. The `AdminDashboard` type in section 5 was removed.
- **Cancelling an upload:** `upload()` from Vercel Blob throws its own `BlobRequestAbortedError` when cancelled. `uploadFile` turns it into an `ABORTED` error, so a cancel isn't reported as a failure.
- **Polling:** `waitForPayment` stops at once when cancelled and doesn't wait past `timeoutMs`.
- **CSV export:** `exportCsv` attaches the link to the page before clicking it, and frees the file's URL a moment later, so the download isn't cancelled.
- **Types defined next to their service:** `CartMergeResult`, `ProductPage`, `DeliveryOptions`, `WaitForPaymentOptions`, `UploadOptions`, `AdminProductEditorData`, `AdminVariationSetDetail`, `AdminDeliveryOption`, `TrainingApplicationFilter` and `MessageFilter`. All are re-exported from `index.ts`.
- **`updateDeliveryOption`** takes `"pickup" | "accra" | "outside"` as the id.
- **`fields.products`** on the 409 from deleting a variation set is a comma-separated string, not an array.

---

## 1. Rules

1. **One class per area, one method per route call.**
   - Each class sits in its own file and gets the shared `ApiClient` through its constructor.
   - `src/services/index.ts` exports one ready-made instance of each class.
2. **Every method uses `try/catch`.**
   - The `catch` passes the error to `errorManager.handle(err, "<Class>.<method>")`.
   - `handle()` turns anything thrown (a network failure, a `{ error }` response, a bug) into one `ApiError`. It logs it, tells any listeners, and returns it for the method to throw.
   - So a component's own `catch` always receives an `ApiError`, with `code`, `status`, `message` and `fields`.
3. **Use these only from Client Components.**
   - Paths are relative (`/api/...`), so these classes only work in the browser.
   - Server Components and layouts read the database directly through `src/db/queries` and the `src/app/api/_lib` readers, as doc 02 section 1 says.
   - Don't import a service in a Server Component.
4. **Request types come from the server's own zod schemas** through `import type` (section 4).
   - The input types can't drift from what the routes validate.
   - Type-only imports disappear at build, so no `server-only` code reaches the browser bundle.
5. **Responses** are unwrapped from `{ data }`.
   - List routes that page return `{ data, page }` as a `Paged<T>`.
   - `204` responses resolve to `void`.

---

## 2. Folder tree

```
src/services/
├─ http/
│  ├─ ApiError.ts            the one error type every service throws
│  ├─ errorManager.ts        try/catch target: normalise, log, notify listeners
│  └─ ApiClient.ts           fetch wrapper: JSON, query strings, {data} unwrapping, paging, downloads
├─ types.ts                  request/response types (inputs inferred from the route schemas)
├─ AuthService.ts            /api/auth/*, /api/admin/auth/login
├─ AccountService.ts         /api/account/profile, orders, designs
├─ FavouritesService.ts      /api/account/favourites/*
├─ CartService.ts            /api/cart/*
├─ CatalogService.ts         /api/catalog/*, /api/search, /api/ready-items/*, /api/site, /api/delivery-options
├─ CheckoutService.ts        /api/promo-codes/check, /api/checkout, /api/orders/[number]/*
├─ UploadService.ts          /api/uploads/* (+ @vercel/blob/client upload)
├─ FormsService.ts           /api/contact, /api/training/applications
├─ admin/
│  ├─ AdminDashboardService.ts
│  ├─ AdminOrdersService.ts
│  ├─ AdminProductsService.ts
│  ├─ AdminCategoriesService.ts
│  ├─ AdminVariationsService.ts
│  ├─ AdminReadyItemsService.ts
│  ├─ AdminHeroSlidesService.ts
│  ├─ AdminPromotionsService.ts
│  ├─ AdminPromoCodesService.ts
│  ├─ AdminTrainingService.ts
│  ├─ AdminMessagesService.ts
│  ├─ AdminSettingsService.ts       settings + delivery options
│  └─ AdminStaffService.ts
└─ index.ts                  singletons: authService, cartService, adminOrdersService, …
```

Three routes have no service method, because the browser never calls them directly:
- `GET /api/payments/paystack/callback`: Paystack redirects the shopper there.
- `POST /api/webhooks/paystack`: Paystack's servers call it.
- The Blob token and completion requests on `POST /api/uploads`: `upload()` from `@vercel/blob/client` sends these itself.

---

## 3. Error management

### `http/ApiError.ts`

Every service rejects with this. It carries what the route sent back (doc 02 section 1, "Response shape"), plus three codes that only the browser can produce.

```ts
import type { ErrorCode } from "@/app/api/_lib/errors";

/* the server's codes, plus failures that happen before or after the route answers */
export type ApiErrorCode = ErrorCode | "NETWORK" | "ABORTED" | "BAD_RESPONSE" | "UPLOAD";

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    /* HTTP status; 0 when the request never got an answer */
    readonly status: number,
    /* per-field messages from a 400/409/422, e.g. { phone: "Enter a phone number" } */
    readonly fields: Record<string, string> = {},
    /* where it was raised, e.g. "CartService.addLine" (set by errorManager) */
    public context?: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  is(...codes: ApiErrorCode[]) {
    return codes.includes(this.code);
  }

  /* the message for one form field, if the server flagged it */
  field(name: string): string | undefined {
    return this.fields[name];
  }

  get hasFieldErrors() {
    return Object.keys(this.fields).length > 0;
  }

  /* 401: send the user to sign in */
  get needsSignIn() {
    return this.code === "UNAUTHENTICATED";
  }

  /* worth offering a "Try again" button */
  get retryable() {
    return this.is("NETWORK", "RATE_LIMITED", "PAYMENT_PROVIDER", "INTERNAL");
  }

  /* reads a non-2xx Response that carries { error: { code, message, fields } } */
  static async fromResponse(res: Response): Promise<ApiError> {
    try {
      const json = (await res.json()) as { error?: { code?: ErrorCode; message?: string; fields?: Record<string, string> } };
      if (json?.error?.code) {
        return new ApiError(json.error.code, json.error.message ?? "Something went wrong.", res.status, json.error.fields ?? {});
      }
    } catch {
      /* not JSON (proxy page, 405 from Next, …) */
    }
    return new ApiError(
      res.status >= 500 ? "INTERNAL" : "BAD_RESPONSE",
      res.status === 405 ? "That action isn't available." : "Something went wrong. Please try again.",
      res.status,
    );
  }

  /* anything thrown → ApiError (already one: returned as is) */
  static from(err: unknown, context?: string): ApiError {
    if (err instanceof ApiError) {
      err.context ??= context;
      return err;
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      return new ApiError("ABORTED", "The request was cancelled.", 0, {}, context, err);
    }
    if (err instanceof TypeError) {
      /* fetch() rejects with TypeError when the network is down or the request was blocked */
      return new ApiError("NETWORK", "Check your internet connection and try again.", 0, {}, context, err);
    }
    return new ApiError("INTERNAL", "Something went wrong. Please try again.", 0, {}, context, err);
  }
}

export const isApiError = (err: unknown): err is ApiError => err instanceof ApiError;
```

### `http/errorManager.ts`

This is the single place every service's `catch` hands its error to.
- It logs in development. In production, `report` is where Sentry or similar would go.
- App-wide listeners get every error except a cancelled request. One example is a toast; another is redirecting to sign-in on a 401.

```ts
import { ApiError } from "./ApiError";

type Listener = (error: ApiError) => void;

class ErrorManager {
  private listeners = new Set<Listener>();

  /* Use in every service catch: `throw errorManager.handle(err, "CartService.addLine")` */
  handle(err: unknown, context: string): ApiError {
    const error = ApiError.from(err, context);
    if (error.code === "ABORTED") return error; // a cancelled request isn't a failure
    this.report(error);
    for (const listen of this.listeners) {
      try {
        listen(error);
      } catch {
        /* a broken listener must not hide the original error */
      }
    }
    return error;
  }

  /* subscribe from a client provider; returns the unsubscribe function */
  onError(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /* the text to show a person, for any thrown value */
  message(err: unknown): string {
    return ApiError.from(err).message;
  }

  private report(error: ApiError) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[api] ${error.context ?? "?"} → ${error.code} (${error.status}): ${error.message}`, error.fields, error.cause ?? "");
    }
    /* production: send INTERNAL / BAD_RESPONSE / NETWORK to monitoring here */
  }
}

export const errorManager = new ErrorManager();
```

Global wiring belongs in a client provider, such as the shop and admin layouts' `Providers`:

```ts
useEffect(
  () =>
    errorManager.onError((e) => {
      if (e.needsSignIn) router.push(`/auth/login?next=${encodeURIComponent(location.pathname)}`);
      else if (!e.hasFieldErrors) toast.error(e.message); // field errors are shown on the form instead
    }),
  [router],
);
```

### The pattern every method follows

```ts
async addLine(line: CartLineInput): Promise<CartView> {
  try {
    return await this.api.post<CartView>("/api/cart/items", line);
  } catch (err) {
    throw errorManager.handle(err, "CartService.addLine");
  }
}
```

- The `try` covers all the work: building the request, the call, and any shaping of the result.
- The `catch` always rethrows what `handle()` returns, so callers can still react.
- The method never returns `null` to mean "it failed".
- Any extra logic goes inside the `try`, such as polling or a second request. Then its errors are handled in the same way.

---

## 4. `http/ApiClient.ts`

```ts
import { ApiError } from "./ApiError";

export type QueryValue = string | number | boolean | null | undefined | (string | number)[];
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

export interface Page {
  limit: number;
  offset: number;
  total: number;
}
export interface Paged<T> {
  data: T[];
  page: Page;
}

/* encodes one path segment: seg("EMF-24201"), seg("apparel/t-shirts") → "apparel%2Ft-shirts" */
export const seg = (value: string) => encodeURIComponent(value);

export class ApiClient {
  constructor(private readonly baseUrl = "") {}

  get<T>(path: string, opts?: Omit<RequestOptions, "body">) {
    return this.request<T>("GET", path, opts);
  }
  post<T>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("POST", path, { ...opts, body });
  }
  patch<T>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("PATCH", path, { ...opts, body });
  }
  put<T>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("PUT", path, { ...opts, body });
  }
  delete<T = void>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("DELETE", path, { ...opts, body });
  }

  /* { data } → data; 204 → undefined */
  async request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
    const res = await this.send(method, path, opts);
    if (res.status === 204) return undefined as T;
    const json = await this.readJson<{ data: T }>(res);
    return json.data;
  }

  /* list routes that page: { data, page } */
  async paged<T>(path: string, opts: Omit<RequestOptions, "body"> = {}): Promise<Paged<T>> {
    const res = await this.send("GET", path, opts);
    return this.readJson<Paged<T>>(res);
  }

  /* file responses (CSV export) */
  async download(path: string, opts: Omit<RequestOptions, "body"> = {}): Promise<{ blob: Blob; filename?: string }> {
    const res = await this.send("GET", path, opts);
    const disposition = res.headers.get("content-disposition") ?? "";
    const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1];
    return { blob: await res.blob(), filename };
  }

  private async send(method: string, path: string, { query, body, signal, headers }: RequestOptions): Promise<Response> {
    const hasBody = body !== undefined;
    /* fetch rejects with TypeError/AbortError: ApiError.from (in errorManager) maps both */
    const res = await fetch(this.baseUrl + path + toQueryString(query), {
      method,
      body: hasBody ? JSON.stringify(body) : undefined,
      headers: { Accept: "application/json", ...(hasBody && { "Content-Type": "application/json" }), ...headers },
      credentials: "same-origin", // sends emf_session; the browser adds Origin on writes (CSRF check)
      cache: "no-store",
      signal,
    });
    if (!res.ok) throw await ApiError.fromResponse(res);
    return res;
  }

  private async readJson<T>(res: Response): Promise<T> {
    try {
      return (await res.json()) as T;
    } catch (err) {
      throw new ApiError("BAD_RESPONSE", "The server sent something unexpected. Please try again.", res.status, {}, undefined, err);
    }
  }
}

function toQueryString(query?: Query) {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export const apiClient = new ApiClient();
```

Arrays become comma lists, e.g. `status: ["new", "proof"]` sends `?status=new,proof`. That's the form `/api/admin/orders` reads.

---

## 5. `types.ts`

Request bodies are taken from the zod schemas the routes validate with, using `z.input` (the shape before defaults and transforms run). Response types come from `src/types/*`, or from the `_lib` helpers where the API returns more than the UI types have.

```ts
import type { z } from "zod";

/* request bodies, straight from the routes' schemas */
import type {
  changePasswordInput, deleteAccountInput, forgotInput, profileInput, resetInput,
  signInInput, signUpInput, staffInviteInput, staffSignInInput, staffUpdateInput,
} from "@/app/api/_lib/auth";
import type { cartLineInput } from "@/app/api/_lib/cart";
import type { categoryInput, productInput, variationInput } from "@/app/api/_lib/admin-catalog";
import type {
  contactInput, deliveryOptionInput, heroSlideInput, promoCodeInput, promoDealInput, promoPageInput,
  readyItemInput, trainingApplicationInput, trainingInput, APPLICATION_STATUSES, MESSAGE_STATUSES,
} from "@/app/api/_lib/content";
import type { uploadRequestInput, UPLOAD_KINDS } from "@/app/api/_lib/uploads";

export type SignUpInput = z.input<typeof signUpInput>;
export type SignInInput = z.input<typeof signInInput>;
export type StaffSignInInput = z.input<typeof staffSignInInput>;
export type ForgotPasswordInput = z.input<typeof forgotInput>;
export type ResetPasswordInput = z.input<typeof resetInput>;
export type ChangePasswordInput = z.input<typeof changePasswordInput>;
export type ProfileInput = z.input<typeof profileInput>;
export type DeleteAccountInput = z.input<typeof deleteAccountInput>;
export type StaffInviteInput = z.input<typeof staffInviteInput>;
export type StaffUpdateInput = z.input<typeof staffUpdateInput>;

export type CartLineInput = z.input<typeof cartLineInput>;

export type ProductInput = z.input<typeof productInput>;
export type CategoryInput = z.input<typeof categoryInput>;
export type VariationInput = z.input<typeof variationInput>;

export type ReadyItemInput = z.input<typeof readyItemInput>;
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

export type UploadKind = (typeof UPLOAD_KINDS)[number];
export type UploadRequest = z.input<typeof uploadRequestInput>;

/* response shapes the _lib helpers define */
export type { PublicUser, StaffAccount } from "@/app/api/_lib/auth";
export type { CartView, CartProblem } from "@/app/api/_lib/cart";
export type { AdminProductDetail, AdminCategoryDetail, AdminVariationSet } from "@/app/api/_lib/admin-catalog";
export type { PromoCode, TrainingApplication, ContactMessage } from "@/app/api/_lib/content";
export type { CustomerOrder, AdminOrderDto } from "@/app/api/_lib/orders";
export type { SettingKey, SiteSettings } from "@/db/schema";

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

export interface AdminDashboard {
  orders: import("@/types/admin").AdminOrder[];
  productCount: number;
  draftCount: number;
  categoryCount: number;
  byStatus: Record<AdminOrderStatusValue, number>;
  openOrders: number;
  newOrders: number;
  awaitingPayment: number;
  revenueThisWeek: number;
  weekStart: string;
  latestOrders: import("@/app/api/_lib/orders").AdminOrderDto[];
}

export interface AdminProductFilter {
  category?: string;
  status?: "published" | "draft";
  q?: string;
  limit?: number;
  offset?: number;
}
export type BulkAction = "publish" | "unpublish" | "delete";
```

Check `AdminDashboard` and the variation detail type against the route files when building. They are typed from the route reports, and TypeScript will flag any difference once a component uses them.

---

## 6. Storefront services

Every file imports `ApiClient` / `apiClient`, `seg`, and `errorManager`. In each class, `constructor(private readonly api: ApiClient = apiClient) {}` lets tests pass in a fake client.

### `AuthService.ts`

```ts
import type { AdminSession } from "@/types/admin";
import { apiClient, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type {
  ChangePasswordInput, ForgotPasswordInput, PublicUser, ResetPasswordInput,
  SignInInput, SignUpInput, StaffSignInInput,
} from "./types";

export class AuthService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* POST /api/auth/sign-up → sets the session cookie */
  async signUp(input: SignUpInput): Promise<PublicUser> {
    try {
      const { user } = await this.api.post<{ user: PublicUser }>("/api/auth/sign-up", input);
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.signUp");
    }
  }

  /* POST /api/auth/login  { login: email or phone, password, remember? } */
  async login(input: SignInInput): Promise<PublicUser> {
    try {
      const { user } = await this.api.post<{ user: PublicUser }>("/api/auth/login", input);
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.login");
    }
  }

  /* POST /api/admin/auth/login: 403 for customer accounts */
  async staffLogin(input: StaffSignInInput): Promise<AdminSession & { id: string }> {
    try {
      const { user } = await this.api.post<{ user: AdminSession & { id: string } }>("/api/admin/auth/login", input);
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.staffLogin");
    }
  }

  /* POST /api/auth/logout → 204 */
  async logout(): Promise<void> {
    try {
      await this.api.post<void>("/api/auth/logout");
    } catch (err) {
      throw errorManager.handle(err, "AuthService.logout");
    }
  }

  /* GET /api/auth/session → the signed-in user or null */
  async getSession(signal?: AbortSignal): Promise<PublicUser | null> {
    try {
      const { user } = await this.api.get<{ user: PublicUser | null }>("/api/auth/session", { signal });
      return user;
    } catch (err) {
      throw errorManager.handle(err, "AuthService.getSession");
    }
  }

  /* POST /api/auth/forgot-password → always succeeds (202), never says whether the account exists */
  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    try {
      await this.api.post("/api/auth/forgot-password", input);
    } catch (err) {
      throw errorManager.handle(err, "AuthService.forgotPassword");
    }
  }

  /* POST /api/auth/reset-password { token, password } → 204; 422 fields.token if expired */
  async resetPassword(input: ResetPasswordInput): Promise<void> {
    try {
      await this.api.post<void>("/api/auth/reset-password", input);
    } catch (err) {
      throw errorManager.handle(err, "AuthService.resetPassword");
    }
  }

  /* POST /api/auth/change-password { current, next } → 204; other sessions are signed out */
  async changePassword(input: ChangePasswordInput): Promise<void> {
    try {
      await this.api.post<void>("/api/auth/change-password", input);
    } catch (err) {
      throw errorManager.handle(err, "AuthService.changePassword");
    }
  }
}
```

### `AccountService.ts`

```ts
import type { SavedDesign } from "@/types/account";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { CustomerOrder, DeleteAccountInput, ProfileInput, PublicUser } from "./types";

export class AccountService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/account/profile */
  async getProfile(): Promise<PublicUser> {
    try {
      return await this.api.get<PublicUser>("/api/account/profile");
    } catch (err) {
      throw errorManager.handle(err, "AccountService.getProfile");
    }
  }

  /* PATCH /api/account/profile: null or "" clears phone/business/address; 409 fields.email/phone */
  async updateProfile(input: ProfileInput): Promise<PublicUser> {
    try {
      return await this.api.patch<PublicUser>("/api/account/profile", input);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.updateProfile");
    }
  }

  /* DELETE /api/account/profile { password } → 204, cookie cleared */
  async deleteAccount(input: DeleteAccountInput): Promise<void> {
    try {
      await this.api.delete("/api/account/profile", input);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.deleteAccount");
    }
  }

  /* GET /api/account/orders */
  async listOrders(): Promise<CustomerOrder[]> {
    try {
      return await this.api.get<CustomerOrder[]>("/api/account/orders");
    } catch (err) {
      throw errorManager.handle(err, "AccountService.listOrders");
    }
  }

  /* GET /api/account/orders/[number]: 404 unless it's the shopper's */
  async getOrder(number: string): Promise<CustomerOrder> {
    try {
      return await this.api.get<CustomerOrder>(`/api/account/orders/${seg(number)}`);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.getOrder");
    }
  }

  /* GET /api/account/designs */
  async listDesigns(): Promise<SavedDesign[]> {
    try {
      return await this.api.get<SavedDesign[]>("/api/account/designs");
    } catch (err) {
      throw errorManager.handle(err, "AccountService.listDesigns");
    }
  }

  /* DELETE /api/account/designs/[id] → 204 */
  async removeDesign(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/account/designs/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AccountService.removeDesign");
    }
  }
}
```

### `FavouritesService.ts`

`productId` can be the product uuid, its EMF code, or `"category/item"` (the localStorage form). `seg()` encodes the slash as `%2F`, which the delete route expects.

```ts
import type { FavouriteItem } from "@/types/favourites";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";

export class FavouritesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/account/favourites */
  async list(): Promise<FavouriteItem[]> {
    try {
      return await this.api.get<FavouriteItem[]>("/api/account/favourites");
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.list");
    }
  }

  /* POST /api/account/favourites { productId }: adding twice is fine */
  async add(productId: string): Promise<FavouriteItem> {
    try {
      return await this.api.post<FavouriteItem>("/api/account/favourites", { productId });
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.add");
    }
  }

  /* DELETE /api/account/favourites/[productId] → 204 */
  async remove(productId: string): Promise<void> {
    try {
      await this.api.delete(`/api/account/favourites/${seg(productId)}`);
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.remove");
    }
  }

  /* POST /api/account/favourites/merge { ids } after sign-in; returns the merged list */
  async mergeFromDevice(ids: string[]): Promise<FavouriteItem[]> {
    try {
      return await this.api.post<FavouriteItem[]>("/api/account/favourites/merge", { ids });
    } catch (err) {
      throw errorManager.handle(err, "FavouritesService.mergeFromDevice");
    }
  }
}
```

### `CartService.ts`

Signed-in carts use the server. Guests keep localStorage and price their lines with `quote()`. On the signed-in cart, `line.id` is the `cart_items` id, which `setQuantity` and `removeLine` take.

```ts
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { CartLineInput, CartQuote, CartView } from "./types";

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
  async mergeFromDevice(lines: CartLineInput[]): Promise<CartView & { problems: { index: number; message: string }[] }> {
    try {
      return await this.api.post("/api/cart/merge", { lines });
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
```

### `CatalogService.ts`

These are public reads for Client Components, such as search-as-you-type and the menu after an admin change. Pages should keep rendering this data on the server.

```ts
import type { CategoryMenuItem } from "@/types/navigation";
import type { DeliveryOption, Product } from "@/types/product";
import type { SearchOutcome } from "@/types/search";
import type { ReadyItem } from "@/types/site";
import type { SiteContent } from "@/types/home";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { SearchParams, SiteSettings } from "./types";

export class CatalogService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/catalog/categories */
  async getMenu(): Promise<CategoryMenuItem[]> {
    try {
      return await this.api.get<CategoryMenuItem[]>("/api/catalog/categories");
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getMenu");
    }
  }

  /* GET /api/catalog/products/[category]/[item]: 404 for drafts and hidden categories */
  async getProduct(category: string, item: string): Promise<Product & { images: string[] }> {
    try {
      return await this.api.get(`/api/catalog/products/${seg(category)}/${seg(item)}`);
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getProduct");
    }
  }

  /* GET /api/search?q=&category=&sort=: pass an AbortSignal to cancel stale keystrokes */
  async search(params: SearchParams, signal?: AbortSignal): Promise<SearchOutcome> {
    try {
      return await this.api.get<SearchOutcome>("/api/search", { query: { ...params }, signal });
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.search");
    }
  }

  /* GET /api/ready-items?tag=&featured= */
  async listReadyItems(filter: { tag?: string; featured?: boolean } = {}): Promise<ReadyItem[]> {
    try {
      return await this.api.get<ReadyItem[]>("/api/ready-items", { query: filter });
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.listReadyItems");
    }
  }

  /* GET /api/ready-items/[slug] */
  async getReadyItem(slug: string): Promise<ReadyItem> {
    try {
      return await this.api.get<ReadyItem>(`/api/ready-items/${seg(slug)}`);
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getReadyItem");
    }
  }

  /* GET /api/site: what useSiteContent() returns */
  async getSiteContent(): Promise<SiteContent> {
    try {
      return await this.api.get<SiteContent>("/api/site");
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getSiteContent");
    }
  }

  /* GET /api/delivery-options → { delivery, rush } */
  async getDeliveryOptions(): Promise<{ delivery: DeliveryOption[]; rush: SiteSettings["rush_order"] }> {
    try {
      return await this.api.get("/api/delivery-options");
    } catch (err) {
      throw errorManager.handle(err, "CatalogService.getDeliveryOptions");
    }
  }
}
```

### `CheckoutService.ts`

```ts
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { ApiError } from "./http/ApiError";
import { errorManager } from "./http/errorManager";
import type { CheckoutInput, OrderStatusResult, PaymentStart, PlaceOrderResult, PromoCheck } from "./types";

export class CheckoutService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* POST /api/promo-codes/check { code, subtotal }: 422 with the reason in message + fields.code */
  async checkPromo(code: string, subtotal: number): Promise<PromoCheck> {
    try {
      return await this.api.post<PromoCheck>("/api/promo-codes/check", { code, subtotal });
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.checkPromo");
    }
  }

  /*
    POST /api/checkout → 201 { order, payment, paymentError? }
    momo/card: send the shopper to payment.authorizationUrl. cash or a free order: payment is null.
    400 fields["customer.email"] when paying online without an email; 422 fields["lines.i"] per bad line.
  */
  async placeOrder(input: CheckoutInput): Promise<PlaceOrderResult> {
    try {
      return await this.api.post<PlaceOrderResult>("/api/checkout", input);
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.placeOrder");
    }
  }

  /* POST /api/orders/[number]/pay { phone (guests), email? (if the order has none) } */
  async payOrder(number: string, proof: { phone?: string; email?: string } = {}): Promise<PaymentStart> {
    try {
      return await this.api.post<PaymentStart>(`/api/orders/${seg(number)}/pay`, proof);
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.payOrder");
    }
  }

  /* GET /api/orders/[number]/status?phone=: guests must send the phone on the order */
  async getOrderStatus(number: string, phone?: string, signal?: AbortSignal): Promise<OrderStatusResult> {
    try {
      return await this.api.get<OrderStatusResult>(`/api/orders/${seg(number)}/status`, { query: { phone }, signal });
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.getOrderStatus");
    }
  }

  /*
    For the confirmation page after Paystack sends the shopper back to /checkout?placed={number}:
    polls the status until the payment is no longer pending, or gives up after `timeoutMs`
    (the webhook may still settle it later; the page then says "we'll confirm shortly").
  */
  async waitForPayment(
    number: string,
    { phone, intervalMs = 3000, timeoutMs = 60_000, signal }: { phone?: string; intervalMs?: number; timeoutMs?: number; signal?: AbortSignal } = {},
  ): Promise<OrderStatusResult> {
    try {
      const until = Date.now() + timeoutMs;
      for (;;) {
        const status = await this.api.get<OrderStatusResult>(`/api/orders/${seg(number)}/status`, { query: { phone }, signal });
        if (status.paymentStatus !== "pending" || Date.now() >= until) return status;
        await sleep(intervalMs, signal);
      }
    } catch (err) {
      throw errorManager.handle(err, "CheckoutService.waitForPayment");
    }
  }
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new ApiError("ABORTED", "The request was cancelled.", 0));
    }, { once: true });
  });
}
```

### `UploadService.ts`

This follows the Vercel Blob flow from doc 02's status note: **start → `upload()` → complete**.
- Design files can be uploaded by anyone. Every other kind needs a staff account.
- Staff pictures go through `utils/imageFit.ts` before `uploadFile`. Most use `fitImage`, which crops or pads to a fixed size. Home page banners and the promotions pictures use `shrinkImage`: the picture keeps its shape, is at most 2560px on its long side (1440px for the phone and home block pictures) and is never enlarged. Profile photos use `cropImage`: the person lines up a square in `PhotoCropDialog`, saved at 512 × 512.

```ts
import { upload } from "@vercel/blob/client";
import { apiClient, seg, type ApiClient } from "./http/ApiClient";
import { ApiError } from "./http/ApiError";
import { errorManager } from "./http/errorManager";
import type { UploadedFile, UploadKind, UploadStart } from "./types";

export interface UploadOptions {
  onProgress?: (percentage: number) => void;
  signal?: AbortSignal;
}

export class UploadService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* step 1: POST /api/uploads { kind, filename, mimeType, size }: 400 fields.mimeType / fields.size */
  async start(kind: UploadKind, file: File): Promise<UploadStart> {
    try {
      return await this.api.post<UploadStart>("/api/uploads", {
        kind,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      });
    } catch (err) {
      throw errorManager.handle(err, "UploadService.start");
    }
  }

  /* step 3: POST /api/uploads/[id]/complete → { id, url }; safe to call twice */
  async complete(uploadId: string): Promise<UploadedFile> {
    try {
      return await this.api.post<UploadedFile>(`/api/uploads/${seg(uploadId)}/complete`);
    } catch (err) {
      throw errorManager.handle(err, "UploadService.complete");
    }
  }

  /* all three steps; returns the id to send with cart lines / product photos */
  async uploadFile(kind: UploadKind, file: File, { onProgress, signal }: UploadOptions = {}): Promise<UploadedFile> {
    try {
      const s = await this.api.post<UploadStart>("/api/uploads", {
        kind,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      }, { signal });

      try {
        await upload(s.pathname, file, {
          access: s.access,
          contentType: s.contentType, // required: the token only allows this type
          handleUploadUrl: s.handleUploadUrl,
          clientPayload: s.clientPayload,
          multipart: s.multipart,
          abortSignal: signal,
          onUploadProgress: ({ percentage }) => onProgress?.(percentage),
        });
      } catch (err) {
        if (signal?.aborted) throw err;
        /* upload() only says "Failed to retrieve the client token" or similar */
        throw new ApiError("UPLOAD", `We couldn't upload ${file.name}. Please try again.`, 0, {}, undefined, err);
      }

      return await this.api.post<UploadedFile>(`/api/uploads/${seg(s.uploadId)}/complete`, undefined, { signal });
    } catch (err) {
      throw errorManager.handle(err, "UploadService.uploadFile");
    }
  }

  /* staff link to open a (possibly private) design file */
  fileUrl(uploadId: string, download = false) {
    return `/api/uploads/${seg(uploadId)}/file${download ? "?download=1" : ""}`;
  }
}
```

### `FormsService.ts`

```ts
import { apiClient, type ApiClient } from "./http/ApiClient";
import { errorManager } from "./http/errorManager";
import type { ContactInput, TrainingApplicationInput } from "./types";

export class FormsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* POST /api/contact → 201 { id }; then open WhatsApp as today */
  async sendContact(input: ContactInput): Promise<{ id: string }> {
    try {
      return await this.api.post<{ id: string }>("/api/contact", input);
    } catch (err) {
      throw errorManager.handle(err, "FormsService.sendContact");
    }
  }

  /* POST /api/training/applications → 201 { id }; 422 if the course is closed or full */
  async applyForTraining(input: TrainingApplicationInput): Promise<{ id: string }> {
    try {
      return await this.api.post<{ id: string }>("/api/training/applications", input);
    } catch (err) {
      throw errorManager.handle(err, "FormsService.applyForTraining");
    }
  }
}
```

---

## 7. Admin services (`src/services/admin/`)

All of these need a staff session. `AdminStaffService` needs the owner. They use the same imports and the same `try/catch` shape. Paths that take an id or slug always pass it through `seg()`.

### `AdminDashboardService.ts`

```ts
export class AdminDashboardService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/dashboard */
  async getSummary(): Promise<AdminDashboard> {
    try {
      return await this.api.get<AdminDashboard>("/api/admin/dashboard");
    } catch (err) {
      throw errorManager.handle(err, "AdminDashboardService.getSummary");
    }
  }
}
```

### `AdminOrdersService.ts`

```ts
export class AdminOrdersService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/orders?status=&payment=&q=&from=&to=&limit=&offset= */
  async list(filter: AdminOrderFilter = {}): Promise<Paged<AdminOrderDto>> {
    try {
      return await this.api.paged<AdminOrderDto>("/api/admin/orders", { query: { ...filter } });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.list");
    }
  }

  /* GET /api/admin/orders/export (same filters) → CSV; saves it in the browser */
  async exportCsv(filter: Omit<AdminOrderFilter, "limit" | "offset"> = {}): Promise<void> {
    try {
      const { blob, filename } = await this.api.download("/api/admin/orders/export", { query: { ...filter } });
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: filename ?? "orders.csv" });
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.exportCsv");
    }
  }

  /* GET /api/admin/orders/[number]: with files, history and payments */
  async get(number: string): Promise<AdminOrderDto> {
    try {
      return await this.api.get<AdminOrderDto>(`/api/admin/orders/${seg(number)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.get");
    }
  }

  /* PATCH /api/admin/orders/[number] { dueOn } (null clears it) */
  async setDueDate(number: string, dueOn: string | null): Promise<AdminOrderDto> {
    try {
      return await this.api.patch<AdminOrderDto>(`/api/admin/orders/${seg(number)}`, { dueOn });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.setDueDate");
    }
  }

  /* POST …/status { status, note? }: 409 when the move isn't allowed (message says why) */
  async changeStatus(number: string, status: AdminOrderStatusValue, note?: string): Promise<AdminOrderDto> {
    try {
      return await this.api.post<AdminOrderDto>(`/api/admin/orders/${seg(number)}/status`, { status, note });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.changeStatus");
    }
  }

  /* POST …/notes { note } */
  async addNote(number: string, note: string): Promise<AdminOrderDto> {
    try {
      return await this.api.post<AdminOrderDto>(`/api/admin/orders/${seg(number)}/notes`, { note });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.addNote");
    }
  }

  /* POST …/payments: "Mark as paid" and refunds; 409 if already paid */
  async recordPayment(number: string, input: ManualPaymentInput): Promise<AdminOrderDto> {
    try {
      return await this.api.post<AdminOrderDto>(`/api/admin/orders/${seg(number)}/payments`, input);
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.recordPayment");
    }
  }

  /* POST …/payment-link { email? }: email needed when the order has none (400 fields.email) */
  async createPaymentLink(number: string, email?: string): Promise<PaymentLink> {
    try {
      return await this.api.post<PaymentLink>(`/api/admin/orders/${seg(number)}/payment-link`, { email });
    } catch (err) {
      throw errorManager.handle(err, "AdminOrdersService.createPaymentLink");
    }
  }
}
```

### `AdminProductsService.ts`

Photos are sent as `{ uploadId }` from `uploadService.uploadFile("product_image", file)`, or as `{ url }` for pictures already saved. The optional product video works the same way with `"product_video"`: one MP4 or WebM, up to 50 MB. A replaced or removed video is deleted from storage once no product uses it. The Features box is split into `highlights` by `toFeatures` in `utils/admin.ts`, which drops pasted numbers and bullets.

```ts
export class AdminProductsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/products?category=&status=&q=&limit=&offset= */
  async list(filter: AdminProductFilter = {}): Promise<Paged<AdminProduct>> {
    try {
      return await this.api.paged<AdminProduct>("/api/admin/products", { query: { ...filter } });
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.list");
    }
  }

  /* POST /api/admin/products → 201; 409 slug taken, 422 bad tiers / variation keys */
  async create(input: ProductInput): Promise<AdminProductDetail> {
    try {
      return await this.api.post<AdminProductDetail>("/api/admin/products", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.create");
    }
  }

  /* POST /api/admin/products/bulk { action, codes } → { changed } */
  async bulk(action: BulkAction, codes: string[]): Promise<{ changed: number }> {
    try {
      return await this.api.post<{ changed: number }>("/api/admin/products/bulk", { action, codes });
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.bulk");
    }
  }

  /* GET /api/admin/products/[code]: everything the editor needs */
  async get(code: string): Promise<AdminProductDetail> {
    try {
      return await this.api.get<AdminProductDetail>(`/api/admin/products/${seg(code)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.get");
    }
  }

  /* PATCH /api/admin/products/[code] */
  async update(code: string, patch: Partial<ProductInput>): Promise<AdminProductDetail> {
    try {
      return await this.api.patch<AdminProductDetail>(`/api/admin/products/${seg(code)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.update");
    }
  }

  /* DELETE /api/admin/products/[code] → 204 */
  async remove(code: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/products/${seg(code)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminProductsService.remove");
    }
  }
}
```

### `AdminCategoriesService.ts`

```ts
export class AdminCategoriesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/categories */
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

  /* PUT /api/admin/categories/order { slugs } → 204 */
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

  /* PATCH /api/admin/categories/[slug]: sections are synced by slug */
  async update(slug: string, patch: Partial<CategoryInput>): Promise<AdminCategoryDetail> {
    try {
      return await this.api.patch<AdminCategoryDetail>(`/api/admin/categories/${seg(slug)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.update");
    }
  }

  /* DELETE /api/admin/categories/[slug] { moveProductsTo? } → 204; 409 if products remain */
  async remove(slug: string, moveProductsTo?: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/categories/${seg(slug)}`, { moveProductsTo });
    } catch (err) {
      throw errorManager.handle(err, "AdminCategoriesService.remove");
    }
  }
}
```

### `AdminVariationsService.ts`

```ts
export class AdminVariationsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/variations: with usage counts */
  async list(): Promise<AdminVariationSet[]> {
    try {
      return await this.api.get<AdminVariationSet[]>("/api/admin/variations");
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.list");
    }
  }

  /* POST /api/admin/variations → 201 */
  async create(input: VariationInput): Promise<AdminVariationSet> {
    try {
      return await this.api.post<AdminVariationSet>("/api/admin/variations", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.create");
    }
  }

  /* GET /api/admin/variations/[id]: the set plus the products using it */
  async get(id: string): Promise<AdminVariationSet & { products: { code: string; name: string }[] }> {
    try {
      return await this.api.get(`/api/admin/variations/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.get");
    }
  }

  /* PATCH /api/admin/variations/[id]: choices are replaced */
  async update(id: string, patch: Partial<VariationInput>): Promise<AdminVariationSet> {
    try {
      return await this.api.patch<AdminVariationSet>(`/api/admin/variations/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.update");
    }
  }

  /* DELETE /api/admin/variations/[id] → 204; 409 while in use (fields.products lists the codes) */
  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/variations/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminVariationsService.remove");
    }
  }
}
```

### Lists with the same shape: ready items, hero slides, promotions

Three areas share the same six calls: list, create, reorder, get, update and remove. A small generic class keeps each `try/catch` in one place, and each area becomes a short subclass.

```ts
/* admin/OrderedCollectionService.ts */
export class OrderedCollectionService<T, Input> {
  constructor(
    private readonly base: string, // e.g. "/api/admin/hero-slides"
    private readonly name: string, // e.g. "AdminHeroSlidesService", for error context
    protected readonly api: ApiClient = apiClient,
  ) {}

  async list(): Promise<T[]> {
    try {
      return await this.api.get<T[]>(this.base);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.list`);
    }
  }

  async create(input: Input): Promise<T> {
    try {
      return await this.api.post<T>(this.base, input);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.create`);
    }
  }

  /* PUT …/order { ids }: must list every row once, else 422 "the list has changed" */
  async reorder(ids: string[]): Promise<void> {
    try {
      await this.api.put(`${this.base}/order`, { ids });
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.reorder`);
    }
  }

  async get(id: string): Promise<T> {
    try {
      return await this.api.get<T>(`${this.base}/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.get`);
    }
  }

  /* PATCH: a field left out stays; null clears it */
  async update(id: string, patch: Partial<Input>): Promise<T> {
    try {
      return await this.api.patch<T>(`${this.base}/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.update`);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`${this.base}/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, `${this.name}.remove`);
    }
  }
}
```

```ts
/* admin/AdminReadyItemsService.ts */
export class AdminReadyItemsService extends OrderedCollectionService<ReadyItem, ReadyItemInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/ready-items", "AdminReadyItemsService", api);
  }
}

/* admin/AdminHeroSlidesService.ts: 409 for a second showcase slide, 422 deleting the showcase */
export class AdminHeroSlidesService extends OrderedCollectionService<HeroSlide, HeroSlideInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/hero-slides", "AdminHeroSlidesService", api);
  }
}

/* admin/AdminPromotionsService.ts: deals, plus the promo page setting */
export class AdminPromotionsService extends OrderedCollectionService<PromoDeal, PromoDealInput> {
  constructor(api?: ApiClient) {
    super("/api/admin/promotions", "AdminPromotionsService", api);
  }

  /* GET /api/admin/promotions/page */
  async getPage(): Promise<PromoPage> {
    try {
      return await this.api.get<PromoPage>("/api/admin/promotions/page");
    } catch (err) {
      throw errorManager.handle(err, "AdminPromotionsService.getPage");
    }
  }

  /* PUT /api/admin/promotions/page */
  async savePage(page: PromoPageInput): Promise<PromoPage> {
    try {
      return await this.api.put<PromoPage>("/api/admin/promotions/page", page);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromotionsService.savePage");
    }
  }
}
```

### `AdminPromoCodesService.ts`

```ts
export class AdminPromoCodesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  async list(): Promise<PromoCode[]> {
    try {
      return await this.api.get<PromoCode[]>("/api/admin/promo-codes");
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.list");
    }
  }

  /* codes are stored upper-case; 409 if the code exists */
  async create(input: PromoCodeInput): Promise<PromoCode> {
    try {
      return await this.api.post<PromoCode>("/api/admin/promo-codes", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.create");
    }
  }

  async update(id: string, patch: Partial<PromoCodeInput>): Promise<PromoCode> {
    try {
      return await this.api.patch<PromoCode>(`/api/admin/promo-codes/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.update");
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/promo-codes/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminPromoCodesService.remove");
    }
  }
}
```

### `AdminTrainingService.ts`

```ts
export class AdminTrainingService {
  constructor(private readonly api: ApiClient = apiClient) {}

  async list(): Promise<TrainingSession[]> {
    try {
      return await this.api.get<TrainingSession[]>("/api/admin/training");
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.list");
    }
  }

  async create(input: TrainingInput): Promise<TrainingSession> {
    try {
      return await this.api.post<TrainingSession>("/api/admin/training", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.create");
    }
  }

  async get(id: string): Promise<TrainingSession> {
    try {
      return await this.api.get<TrainingSession>(`/api/admin/training/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.get");
    }
  }

  async update(id: string, patch: Partial<TrainingInput>): Promise<TrainingSession> {
    try {
      return await this.api.patch<TrainingSession>(`/api/admin/training/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.update");
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.api.delete(`/api/admin/training/${seg(id)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.remove");
    }
  }

  /* GET /api/admin/training/applications?courseId=&status=&limit=&offset= */
  async listApplications(
    filter: { courseId?: string; status?: ApplicationStatus; limit?: number; offset?: number } = {},
  ): Promise<Paged<TrainingApplication>> {
    try {
      return await this.api.paged<TrainingApplication>("/api/admin/training/applications", { query: filter });
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.listApplications");
    }
  }

  /* PATCH …/applications/[id] { status }: 409 for a backwards move */
  async setApplicationStatus(id: string, status: ApplicationStatus): Promise<TrainingApplication> {
    try {
      return await this.api.patch<TrainingApplication>(`/api/admin/training/applications/${seg(id)}`, { status });
    } catch (err) {
      throw errorManager.handle(err, "AdminTrainingService.setApplicationStatus");
    }
  }
}
```

### `AdminMessagesService.ts`

```ts
export class AdminMessagesService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/messages?status=&limit=&offset= */
  async list(filter: { status?: MessageStatus; limit?: number; offset?: number } = {}): Promise<Paged<ContactMessage>> {
    try {
      return await this.api.paged<ContactMessage>("/api/admin/messages", { query: filter });
    } catch (err) {
      throw errorManager.handle(err, "AdminMessagesService.list");
    }
  }

  /* PATCH /api/admin/messages/[id] { status: "new" | "replied" | "closed" } */
  async setStatus(id: string, status: MessageStatus): Promise<ContactMessage> {
    try {
      return await this.api.patch<ContactMessage>(`/api/admin/messages/${seg(id)}`, { status });
    } catch (err) {
      throw errorManager.handle(err, "AdminMessagesService.setStatus");
    }
  }
}
```

### `AdminSettingsService.ts`

```ts
export class AdminSettingsService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/settings: every key, defaults filled in */
  async getAll(): Promise<SiteSettings> {
    try {
      return await this.api.get<SiteSettings>("/api/admin/settings");
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.getAll");
    }
  }

  /* PUT /api/admin/settings/[key]: validated per key; returns the saved value */
  async save<K extends SettingKey>(key: K, value: SiteSettings[K]): Promise<SiteSettings[K]> {
    try {
      return await this.api.put<SiteSettings[K]>(`/api/admin/settings/${seg(key)}`, value);
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.save");
    }
  }

  /* DELETE /api/admin/settings/[key]: the "Reset" button; returns the default */
  async reset<K extends SettingKey>(key: K): Promise<SiteSettings[K]> {
    try {
      return await this.api.delete<SiteSettings[K]>(`/api/admin/settings/${seg(key)}`);
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.reset");
    }
  }

  /* GET /api/admin/delivery-options: active or not */
  async listDeliveryOptions(): Promise<(DeliveryOption & { active: boolean })[]> {
    try {
      return await this.api.get("/api/admin/delivery-options");
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.listDeliveryOptions");
    }
  }

  /* PATCH /api/admin/delivery-options/[id] { label?, timing?, fee?, active? } */
  async updateDeliveryOption(id: string, patch: DeliveryOptionInput): Promise<DeliveryOption & { active: boolean }> {
    try {
      return await this.api.patch(`/api/admin/delivery-options/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminSettingsService.updateDeliveryOption");
    }
  }
}
```

### `AdminStaffService.ts` (owner only)

```ts
export class AdminStaffService {
  constructor(private readonly api: ApiClient = apiClient) {}

  /* GET /api/admin/staff */
  async list(): Promise<StaffAccount[]> {
    try {
      return await this.api.get<StaffAccount[]>("/api/admin/staff");
    } catch (err) {
      throw errorManager.handle(err, "AdminStaffService.list");
    }
  }

  /* POST /api/admin/staff { name, email, role } → 201; a set-password email is sent */
  async invite(input: StaffInviteInput): Promise<StaffAccount> {
    try {
      return await this.api.post<StaffAccount>("/api/admin/staff", input);
    } catch (err) {
      throw errorManager.handle(err, "AdminStaffService.invite");
    }
  }

  /* PATCH /api/admin/staff/[id] { name?, role?, disabled? }: 422 for self-demotion or the last owner */
  async update(id: string, patch: StaffUpdateInput): Promise<StaffAccount> {
    try {
      return await this.api.patch<StaffAccount>(`/api/admin/staff/${seg(id)}`, patch);
    } catch (err) {
      throw errorManager.handle(err, "AdminStaffService.update");
    }
  }
}
```

---

## 8. `index.ts`

```ts
export { ApiClient, apiClient, seg, type Paged, type Page } from "./http/ApiClient";
export { ApiError, isApiError, type ApiErrorCode } from "./http/ApiError";
export { errorManager } from "./http/errorManager";
export type * from "./types";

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
import { AdminVariationsService } from "./admin/AdminVariationsService";
import { AdminReadyItemsService } from "./admin/AdminReadyItemsService";
import { AdminHeroSlidesService } from "./admin/AdminHeroSlidesService";
import { AdminPromotionsService } from "./admin/AdminPromotionsService";
import { AdminPromoCodesService } from "./admin/AdminPromoCodesService";
import { AdminTrainingService } from "./admin/AdminTrainingService";
import { AdminMessagesService } from "./admin/AdminMessagesService";
import { AdminSettingsService } from "./admin/AdminSettingsService";
import { AdminStaffService } from "./admin/AdminStaffService";

export const authService = new AuthService();
export const accountService = new AccountService();
export const favouritesService = new FavouritesService();
export const cartService = new CartService();
export const catalogService = new CatalogService();
export const checkoutService = new CheckoutService();
export const uploadService = new UploadService();
export const formsService = new FormsService();

export const adminDashboardService = new AdminDashboardService();
export const adminOrdersService = new AdminOrdersService();
export const adminProductsService = new AdminProductsService();
export const adminCategoriesService = new AdminCategoriesService();
export const adminVariationsService = new AdminVariationsService();
export const adminReadyItemsService = new AdminReadyItemsService();
export const adminHeroSlidesService = new AdminHeroSlidesService();
export const adminPromotionsService = new AdminPromotionsService();
export const adminPromoCodesService = new AdminPromoCodesService();
export const adminTrainingService = new AdminTrainingService();
export const adminMessagesService = new AdminMessagesService();
export const adminSettingsService = new AdminSettingsService();
export const adminStaffService = new AdminStaffService();
```

---

## 9. Using a service in a component

A service has already logged and reported the error. The component only decides what the person sees.

```tsx
"use client";
import { useState } from "react";
import { authService, cartService, favouritesService, isApiError } from "@/services";

export function LoginForm() {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(form: FormData) {
    setBusy(true);
    setFieldErrors({});
    setFormError(null);
    try {
      await authService.login({
        login: String(form.get("login")),
        password: String(form.get("password")),
        remember: form.get("remember") === "on",
      });
      /* doc 02 section 5: bring the device cart and favourites across after sign-in */
      await Promise.all([cartService.mergeFromDevice(readDeviceCart()), favouritesService.mergeFromDevice(readDeviceFavourites())]);
      router.push(next ?? "/account");
    } catch (err) {
      if (isApiError(err) && err.hasFieldErrors) setFieldErrors(err.fields);
      else setFormError(isApiError(err) ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }
  // <input name="login" aria-invalid={!!fieldErrors.login} /> {fieldErrors.login && <p>{fieldErrors.login}</p>}
}
```

Codes to handle on purpose:

| `err.code` | Typical UI |
| --- | --- |
| `VALIDATION` (400) | Show `err.fields` next to the inputs. The keys are the request paths, e.g. `customer.email` or `lines.2`. |
| `UNAUTHENTICATED` (401) | The global listener sends the person to sign in. |
| `FORBIDDEN` (403) | "You don't have access", e.g. a customer on `/admin`. |
| `NOT_FOUND` (404) | Not-found state. Also what a wrong phone number on order status gets. |
| `CONFLICT` (409) | Show the message; it says what clashed, e.g. "That email is already used". |
| `UNPROCESSABLE` (422) | A business rule said no: expired promo code, minimum quantity, sold out, course full. Show the message. |
| `RATE_LIMITED` (429) | "Please wait a little and try again", and disable the button for a while. |
| `PAYMENT_PROVIDER` (502) | Offer "Try again". The order is saved, so retry with `checkoutService.payOrder`. |
| `NETWORK` / `INTERNAL` | A toast with retry (`err.retryable`). |
| `UPLOAD` | Mark that file in `DesignUpload` as failed and let it be retried. |
| `ABORTED` | Ignore it: the component cancelled its own request. |

---

## 10. Route → method index

| Route | Method |
| --- | --- |
| `POST /api/auth/sign-up` | `authService.signUp` |
| `POST /api/auth/login` | `authService.login` |
| `POST /api/auth/logout` | `authService.logout` |
| `GET /api/auth/session` | `authService.getSession` |
| `POST /api/auth/forgot-password` | `authService.forgotPassword` |
| `POST /api/auth/reset-password` | `authService.resetPassword` |
| `POST /api/auth/change-password` | `authService.changePassword` |
| `POST /api/admin/auth/login` | `authService.staffLogin` |
| `GET · PATCH · DELETE /api/account/profile` | `accountService.getProfile` · `updateProfile` · `deleteAccount` |
| `GET /api/account/orders`, `/[number]` | `accountService.listOrders` · `getOrder` |
| `GET /api/account/designs`, `DELETE /[id]` | `accountService.listDesigns` · `removeDesign` |
| `GET · POST /api/account/favourites` | `favouritesService.list` · `add` |
| `DELETE /api/account/favourites/[productId]` | `favouritesService.remove` |
| `POST /api/account/favourites/merge` | `favouritesService.mergeFromDevice` |
| `GET · DELETE /api/cart` | `cartService.get` · `clear` |
| `POST /api/cart/items` | `cartService.addLine` |
| `PATCH · DELETE /api/cart/items/[id]` | `cartService.setQuantity` · `removeLine` |
| `POST /api/cart/merge` | `cartService.mergeFromDevice` |
| `POST /api/cart/quote` | `cartService.quote` |
| `GET /api/catalog/categories` | `catalogService.getMenu` |
| `GET /api/catalog/products/[category]/[item]` | `catalogService.getProduct` |
| `GET /api/search` | `catalogService.search` |
| `GET /api/ready-items`, `/[slug]` | `catalogService.listReadyItems` · `getReadyItem` |
| `GET /api/site` | `catalogService.getSiteContent` |
| `GET /api/delivery-options` | `catalogService.getDeliveryOptions` |
| `POST /api/promo-codes/check` | `checkoutService.checkPromo` |
| `POST /api/checkout` | `checkoutService.placeOrder` |
| `POST /api/orders/[number]/pay` | `checkoutService.payOrder` |
| `GET /api/orders/[number]/status` | `checkoutService.getOrderStatus` · `waitForPayment` |
| `POST /api/uploads`, `/[id]/complete` | `uploadService.start` · `complete` · `uploadFile` |
| `GET /api/uploads/[id]/file` | `uploadService.fileUrl` (a link, not a fetch) |
| `POST /api/contact` | `formsService.sendContact` |
| `POST /api/training/applications` | `formsService.applyForTraining` |
| `GET /api/admin/dashboard` | `adminDashboardService.getSummary` |
| `GET /api/admin/orders`, `/export` | `adminOrdersService.list` · `exportCsv` |
| `GET · PATCH /api/admin/orders/[number]` | `adminOrdersService.get` · `setDueDate` |
| `POST /api/admin/orders/[number]/status` · `/notes` · `/payments` · `/payment-link` | `adminOrdersService.changeStatus` · `addNote` · `recordPayment` · `createPaymentLink` |
| `/api/admin/products` (+ `/bulk`, `/[code]`) | `adminProductsService.list` · `create` · `bulk` · `get` · `update` · `remove` |
| `/api/admin/categories` (+ `/order`, `/[slug]`) | `adminCategoriesService.list` · `create` · `reorder` · `get` · `update` · `remove` |
| `/api/admin/variations` (+ `/[id]`) | `adminVariationsService.list` · `create` · `get` · `update` · `remove` |
| `/api/admin/ready-items` (+ `/order`, `/[id]`) | `adminReadyItemsService.*` (`OrderedCollectionService`) |
| `/api/admin/hero-slides` (+ `/order`, `/[id]`) | `adminHeroSlidesService.*` |
| `/api/admin/promotions` (+ `/order`, `/[id]`, `/page`) | `adminPromotionsService.*` · `getPage` · `savePage` |
| `/api/admin/promo-codes` (+ `/[id]`) | `adminPromoCodesService.list` · `create` · `update` · `remove` |
| `/api/admin/training` (+ `/[id]`, `/applications`, `/applications/[id]`) | `adminTrainingService.*` · `listApplications` · `setApplicationStatus` |
| `/api/admin/messages` (+ `/[id]`) | `adminMessagesService.list` · `setStatus` |
| `/api/admin/settings` (+ `/[key]`) | `adminSettingsService.getAll` · `save` · `reset` |
| `/api/admin/delivery-options` (+ `/[id]`) | `adminSettingsService.listDeliveryOptions` · `updateDeliveryOption` |
| `/api/admin/staff` (+ `/[id]`) | `adminStaffService.list` · `invite` · `update` |
