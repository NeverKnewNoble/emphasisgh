# EmphasisGH: API routes (Next.js Route Handlers)

> **Authentication moved to Better Auth (December 2026).** Sign-in, sessions, password hashing and reset
> tokens are now handled by Better Auth (`src/app/api/_lib/betterAuth.ts`), not by our own code. Where this
> document says otherwise, the code wins:
> - `users` lost `password_hash` and `email_verified_at`; it gained `email_verified` and `image`.
> - Passwords (still Argon2id) live in the new `accounts` table (`provider_id = 'credential'`); Google sign-ins add a `google` row.
> - `sessions` holds Better Auth's token; the cookie is `emf.session_token`, signed with `BETTER_AUTH_SECRET`.
> - `password_reset_tokens` was replaced by Better Auth's `verifications` table (reset and staff-invite links).
> - Migrations `0002_better_auth` (copies the old hashes over) and `0003_drop_old_auth`.
> - Routes: our `/api/auth/*` routes (login, sign-up, logout, forgot/reset/change password, session) keep their
>   request and response shapes but call Better Auth. New: `POST /api/auth/google` and Better Auth's own
>   `/api/auth/[...all]` (Google callback, get-session). Its other HTTP endpoints are switched off.


Every endpoint the storefront and admin need, built as Next.js 16 Route Handlers (`src/app/api/**/route.ts`). Each route is thin: it reads the request, checks who is calling, validates the body with zod, calls one service function from [03-service-functions.md](03-service-functions.md), and returns JSON. Tables are in [01-database-schema.md](01-database-schema.md).

> **Status: built, with no `src/server` folder.** All 79 route files exist. Routes call `src/db/queries/*` directly, and doc 03 is the reference for the business rules. What differs from the rest of this doc:
>
> - **Shared helpers live in `src/app/api/_lib/`.** Next.js doesn't turn `_` folders into routes.
>   - `http.ts`: `handle(level, fn, { skipOrigin?, skipViewer? })`, `body`, `query`, `pageQuery`, `paged`, `created`, `noContent`, `rateLimit` (in memory, per instance).
>     - `handle()` calls `connection()`, so API routes are never prerendered.
>     - It also calls `unstable_rethrow()`, so Next's internal errors pass through it.
>     - A Postgres unique violation becomes a 409.
>   - `errors.ts` (`ApiError`), `session.ts` (sessions: 30 days remembered, 1 day not remembered, 12 h for staff), `cache.ts` (`TAGS`, `invalidate`), `email.ts` (Resend), `paystack.ts`, `phone.ts`.
>   - Area helpers:
>     - `auth.ts`
>     - `catalog.ts`: public mappers and the `"use cache"` readers
>     - `cart.ts`
>     - `pricing.ts`: server-side line prices, rush fee, delivery fee, promos
>     - `orders.ts`
>     - `notify.ts`
>     - `admin-catalog.ts`
>     - `content.ts`
>     - `uploads.ts`
>   - Extra queries are in `src/db/queries/*-routes.ts`.
> - **Uploads use Vercel Blob client uploads,** not presigned S3 URLs.
>   1. `POST /api/uploads` returns `{ uploadId, pathname, access, contentType, handleUploadUrl, clientPayload, multipart }`.
>   2. The browser calls `upload()` from `@vercel/blob/client`.
>   3. Then it calls `POST /api/uploads/[id]/complete` and gets back `{ id, url }`.
>
>   Staff open design files through `GET /api/uploads/[id]/file`. Design files are only truly private when `BLOB_PRIVATE_READ_WRITE_TOKEN` (a private store) is set.
> - **Paying online needs an email.** Paystack requires one. Checkout, `/api/orders/[number]/pay` and the admin payment-link route return 400 on `email` when none is known. The last two accept an `email` in the body.
> - **Response shapes:**
>   - Checkout may return `paymentError` with `payment: null`. The order is still saved, and the shopper can retry through `/pay`.
>   - Cart responses include `dropped` lines.
>   - `/api/delivery-options` returns `{ delivery, rush }`.
>   - Order and admin order responses carry extra fields: totals, rush fee, discount, payments and files. The UI types in `src/types` don't have them yet.

---

## 1. Conventions

### When to use a route and when to call a service directly

| Caller | Use |
| --- | --- |
| Server Component (page, layout) reading data | Call the service directly, e.g. `await catalogService.getProductPage(category, item)`. Fetching your own API from the server adds a network hop for nothing, and the Next docs advise against it. |
| Client Component reading or changing data (cart, favourites, admin editors, forms) | `fetch("/api/...")` |
| Outside callers (Paystack webhook, payment callback) | Route |

So the GET routes below exist for client components. Pages render from services.

### Next.js 16 rules used here

- A handler file is `route.ts` and exports `GET`, `POST`, `PATCH`, `PUT` or `DELETE`. It cannot sit in the same folder as a `page.tsx`, which is why everything lives under `/api`.
- `params` is a Promise. Type it with the global `RouteContext<"/api/…/[id]">` helper and `await ctx.params`.
- `cacheComponents: true` is on in `next.config.ts`. Route handlers run on every request unless they opt into caching. The services cache public reads with `"use cache"` + `cacheTag()` (see 03, section 2).
- After an admin change, the route calls `invalidate(tag)` (`_lib/cache.ts`), which runs `revalidateTag(tag, { expire: 0 })`. The next visit reads the saved data. With `"max"` it would still get the old page once. The single-argument form is deprecated.
- `middleware.ts` is now `proxy.ts`. It does an optimistic cookie check only. Real permission checks happen in every route and every admin layout.

### Response shape

```ts
// success
{ "data": T }
// list with paging
{ "data": T[], "page": { "limit": 50, "offset": 0, "total": 312 } }
// error
{ "error": { "code": "VALIDATION", "message": "Check the highlighted fields.", "fields": { "phone": "Enter a phone number" } } }
```

| Status | `error.code` | When |
| --- | --- | --- |
| 400 | `VALIDATION` | Body or query failed the zod schema; `fields` says which. |
| 401 | `UNAUTHENTICATED` | No valid session. |
| 403 | `FORBIDDEN` | Signed in but not allowed (customer on an admin route, staff on an owner-only route), or bad `Origin`. |
| 404 | `NOT_FOUND` | Row doesn't exist or isn't visible to this caller. |
| 409 | `CONFLICT` | Slug or email already used; variation set still in use; order status can't move that way. |
| 422 | `UNPROCESSABLE` | Valid shape, but a business rule says no: promo code expired, product unpublished, quantity below minimum, sold out. |
| 429 | `RATE_LIMITED` | Too many sign-in, form or checkout attempts. |
| 502 | `PAYMENT_PROVIDER` | Paystack didn't answer or refused. |
| 500 | `INTERNAL` | Anything else. Logged with a request id; the message stays generic. |

### Auth

- Cookie `emf_session`: random 32-byte token, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 30 days. Only its SHA-256 is stored (`sessions.id`).
- Auth levels in the tables below: **public** (anyone), **user** (signed-in customer or staff), **staff** (`role` is `staff` or `owner`), **owner** (`role = 'owner'`).
- CSRF: every non-GET request must carry an `Origin` header matching the site. `SameSite=Lax` covers the rest. The Paystack webhook is exempt and checks its signature instead.
- Rate limits (per IP + per account): sign-in 10/15 min, sign-up 5/hour, forgot-password 3/hour, contact and training forms 5/hour, checkout 10/hour. Use a table or Upstash Redis.

### Shared helpers (`src/server/http.ts`)

```ts
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { AppError } from "@/server/errors";
import { authService } from "@/server/services/auth";

type Level = "public" | "user" | "staff" | "owner";
type Viewer = Awaited<ReturnType<typeof authService.getViewer>>;

/* Wraps a handler: checks the Origin on writes, loads the viewer, enforces the level,
   and turns thrown errors into the JSON error shape. */
export function handle<Ctx>(level: Level, fn: (req: NextRequest, ctx: Ctx, viewer: Viewer) => Promise<Response | unknown>) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);
      const viewer = await authService.getViewer();
      if (level !== "public" && !viewer) throw new AppError("UNAUTHENTICATED", "Please sign in.");
      if ((level === "staff" || level === "owner") && viewer?.role === "customer") throw new AppError("FORBIDDEN", "Staff only.");
      if (level === "owner" && viewer?.role !== "owner") throw new AppError("FORBIDDEN", "Only the owner can do this.");
      const out = await fn(req, ctx, viewer);
      return out instanceof Response ? out : NextResponse.json({ data: out ?? null });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function body<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  return schema.parse(await req.json().catch(() => ({})));
}
export const query = <T>(req: NextRequest, schema: ZodType<T>): T => schema.parse(Object.fromEntries(req.nextUrl.searchParams));

function errorResponse(err: unknown) {
  if (err instanceof ZodError) {
    const fields = Object.fromEntries(err.issues.map((i) => [i.path.join("."), i.message]));
    return NextResponse.json({ error: { code: "VALIDATION", message: "Check the highlighted fields.", fields } }, { status: 400 });
  }
  if (err instanceof AppError) return NextResponse.json({ error: { code: err.code, message: err.message, fields: err.fields } }, { status: err.status });
  console.error(err);
  return NextResponse.json({ error: { code: "INTERNAL", message: "Something went wrong. Please try again." } }, { status: 500 });
}

function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.nextUrl.host) throw new AppError("FORBIDDEN", "Bad origin.");
}
```

### Example route file

`src/app/api/admin/products/[code]/route.ts`

```ts
import type { NextRequest } from "next/server";
import { body, handle } from "@/server/http";
import { productsService } from "@/server/services/products";
import { productInput } from "@/server/validation/products";

type Ctx = RouteContext<"/api/admin/products/[code]">;

export const GET = handle<Ctx>("staff", async (_req, ctx) => {
  const { code } = await ctx.params;
  return productsService.getForEditor(code);
});

export const PATCH = handle<Ctx>("staff", async (req: NextRequest, ctx, viewer) => {
  const { code } = await ctx.params;
  return productsService.update(code, await body(req, productInput.partial()), viewer!);
});

export const DELETE = handle<Ctx>("staff", async (_req, ctx, viewer) => {
  const { code } = await ctx.params;
  await productsService.remove([code], viewer!);
  return new Response(null, { status: 204 });
});
```

### `src/proxy.ts`

```ts
import { NextResponse, type NextRequest } from "next/server";

/* Optimistic only: sends people without a session cookie to the right sign-in page.
   It does not read the database. Every admin route and layout still checks the role. */
export function proxy(req: NextRequest) {
  const signedIn = req.cookies.has("emf_session");
  const { pathname } = req.nextUrl;
  if (!signedIn && pathname.startsWith("/admin") && pathname !== "/admin/login") {
    return NextResponse.redirect(new URL(`/admin/login?next=${encodeURIComponent(pathname)}`, req.url));
  }
  if (!signedIn && pathname.startsWith("/account")) {
    return NextResponse.redirect(new URL(`/auth/login?next=${encodeURIComponent(pathname)}`, req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account/:path*"] };
```

`/account/cart` and `/account/favourites` currently show content to guests (from localStorage). If that should stay, take them out of the matcher.

---

## 2. Folder tree

```
src/app/api/
├─ auth/
│  ├─ sign-up/route.ts             POST
│  ├─ login/route.ts               POST
│  ├─ logout/route.ts              POST
│  ├─ session/route.ts             GET
│  ├─ forgot-password/route.ts     POST
│  ├─ reset-password/route.ts      POST
│  └─ change-password/route.ts     POST
├─ account/
│  ├─ profile/route.ts             GET PATCH DELETE
│  ├─ orders/route.ts              GET
│  ├─ orders/[number]/route.ts     GET
│  ├─ designs/route.ts             GET
│  ├─ designs/[id]/route.ts        DELETE
│  ├─ favourites/route.ts          GET POST
│  ├─ favourites/merge/route.ts    POST
│  └─ favourites/[productId]/route.ts   DELETE
├─ cart/
│  ├─ route.ts                     GET DELETE
│  ├─ items/route.ts               POST
│  ├─ items/[id]/route.ts          PATCH DELETE
│  ├─ merge/route.ts               POST
│  └─ quote/route.ts               POST
├─ catalog/
│  ├─ categories/route.ts          GET
│  └─ products/[category]/[item]/route.ts   GET
├─ search/route.ts                 GET
├─ ready-items/route.ts            GET
├─ ready-items/[slug]/route.ts     GET
├─ site/route.ts                   GET
├─ delivery-options/route.ts       GET
├─ promo-codes/check/route.ts      POST
├─ checkout/route.ts               POST
├─ orders/[number]/pay/route.ts    POST
├─ orders/[number]/status/route.ts GET
├─ payments/paystack/callback/route.ts   GET
├─ webhooks/paystack/route.ts      POST
├─ uploads/route.ts                POST
├─ uploads/[id]/complete/route.ts  POST
├─ contact/route.ts                POST
├─ training/applications/route.ts  POST
└─ admin/
   ├─ auth/login/route.ts          POST
   ├─ dashboard/route.ts           GET
   ├─ orders/route.ts              GET
   ├─ orders/export/route.ts       GET
   ├─ orders/[number]/route.ts     GET PATCH
   ├─ orders/[number]/status/route.ts     POST
   ├─ orders/[number]/notes/route.ts      POST
   ├─ orders/[number]/payments/route.ts   POST
   ├─ orders/[number]/payment-link/route.ts   POST
   ├─ products/route.ts            GET POST
   ├─ products/bulk/route.ts       POST
   ├─ products/[code]/route.ts     GET PATCH DELETE
   ├─ categories/route.ts          GET POST
   ├─ categories/order/route.ts    PUT
   ├─ categories/[slug]/route.ts   GET PATCH DELETE
   ├─ variations/route.ts          GET POST
   ├─ variations/[id]/route.ts     GET PATCH DELETE
   ├─ ready-items/route.ts         GET POST
   ├─ ready-items/order/route.ts   PUT
   ├─ ready-items/[id]/route.ts    GET PATCH DELETE
   ├─ hero-slides/route.ts         GET POST
   ├─ hero-slides/order/route.ts   PUT
   ├─ hero-slides/[id]/route.ts    GET PATCH DELETE
   ├─ promotions/route.ts          GET POST
   ├─ promotions/order/route.ts    PUT
   ├─ promotions/page/route.ts     GET PUT
   ├─ promotions/[id]/route.ts     GET PATCH DELETE
   ├─ promo-codes/route.ts         GET POST
   ├─ promo-codes/[id]/route.ts    PATCH DELETE
   ├─ training/route.ts            GET POST
   ├─ training/[id]/route.ts       GET PATCH DELETE
   ├─ training/applications/route.ts       GET
   ├─ training/applications/[id]/route.ts  PATCH
   ├─ messages/route.ts            GET
   ├─ messages/[id]/route.ts       PATCH
   ├─ settings/route.ts            GET
   ├─ settings/[key]/route.ts      PUT DELETE
   ├─ delivery-options/route.ts    GET
   ├─ delivery-options/[id]/route.ts   PATCH
   ├─ staff/route.ts               GET POST
   └─ staff/[id]/route.ts          PATCH
```

---

## 3. Storefront routes

### 3.1 Auth: `/api/auth/*`

| Method | Path | Auth | Body / query | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/sign-up` | public | `{ name, email, phone, password, terms: true }` | `{ user }` and sets the cookie | `authService.signUp` |
| POST | `/api/auth/login` | public | `{ login, password, remember? }` (`login` is email or phone) | `{ user }` and sets the cookie | `authService.signIn` |
| POST | `/api/auth/logout` | user | none | 204, clears the cookie | `authService.signOut` |
| GET | `/api/auth/session` | public | none | `{ user: Session \| null }` | `authService.getViewer` |
| POST | `/api/auth/forgot-password` | public | `{ email }` | 202 always, so it never reveals whether an account exists | `authService.requestPasswordReset` |
| POST | `/api/auth/reset-password` | public | `{ token, password }` | 204 | `authService.resetPassword` |
| POST | `/api/auth/change-password` | user | `{ current, next }` | 204, other sessions are signed out | `authService.changePassword` |

`user` in responses has the shape of `types/account.ts Session` plus `role`: `{ id, name, email, phone, business, address, smsUpdates, role }`. It never includes `passwordHash`.

### 3.2 Account: `/api/account/*`

| Method | Path | Auth | Body / query | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/account/profile` | user | none | `Session` | `accountService.getProfile` |
| PATCH | `/api/account/profile` | user | `{ name?, email?, phone?, business?, address?, smsUpdates? }` | `Session` | `accountService.updateProfile` |
| DELETE | `/api/account/profile` | user | `{ password }` | 204 | `accountService.deleteAccount` |
| GET | `/api/account/orders` | user | none | `Order[]` (`types/account.ts`) | `ordersService.listForCustomer` |
| GET | `/api/account/orders/[number]` | user | none | `Order`; 404 if it isn't theirs | `ordersService.getForCustomer` |
| GET | `/api/account/designs` | user | none | `SavedDesign[]` | `accountService.listDesigns` |
| DELETE | `/api/account/designs/[id]` | user | none | 204 | `accountService.removeDesign` |
| GET | `/api/account/favourites` | user | none | `FavouriteItem[]` | `favouritesService.list` |
| POST | `/api/account/favourites` | user | `{ productId }` | `FavouriteItem` | `favouritesService.add` |
| DELETE | `/api/account/favourites/[productId]` | user | none | 204 | `favouritesService.remove` |
| POST | `/api/account/favourites/merge` | user | `{ ids: string[] }` ("category/item" ids from localStorage) | `FavouriteItem[]` | `favouritesService.mergeFromDevice` |

### 3.3 Cart: `/api/cart/*`

Guests keep the cart in localStorage as today. Signed-in shoppers use these routes. Prices in every response are worked out on the server.

| Method | Path | Auth | Body / query | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/cart` | user | none | `{ lines: CartLine[], subtotal }` | `cartService.get` |
| DELETE | `/api/cart` | user | none | 204 | `cartService.clear` |
| POST | `/api/cart/items` | user | `CartLineInput` (below) | the cart | `cartService.addLine` |
| PATCH | `/api/cart/items/[id]` | user | `{ quantity }` | the cart | `cartService.setQuantity` |
| DELETE | `/api/cart/items/[id]` | user | none | the cart | `cartService.removeLine` |
| POST | `/api/cart/merge` | user | `{ lines: CartLineInput[] }` | the cart. Called once after sign-in with the device cart, which is then cleared. | `cartService.mergeFromDevice` |
| POST | `/api/cart/quote` | public | `{ lines: CartLineInput[] }` | `{ lines: CartLine[], subtotal, problems: { index, message }[] }` | `cartService.quote` |

```ts
/* what the browser sends for a line; nothing about price */
type CartLineInput =
  | { kind: "product"; productId: string; selection: Record<string, string>; quantity: number; fileIds?: string[] }
  | { kind: "ready"; readyItemId: string; sizeId?: string; quantity: number };
```

`/api/cart/quote` lets the guest cart and the checkout summary show trusted prices and flag lines that changed (product unpublished, option removed, size sold out).

### 3.4 Catalogue and content reads

These exist for client components. Pages call the same services directly.

| Method | Path | Auth | Query | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/catalog/categories` | public | none | `CategoryMenuItem[]` (menu with groups and items) | `catalogService.getMenu` |
| GET | `/api/catalog/products/[category]/[item]` | public | none | `Product` (`types/product.ts`); 404 if draft or hidden | `catalogService.getProductPage` |
| GET | `/api/search` | public | `q`, `category?`, `sort?` = `best` \| `price-low` \| `price-high` | `SearchOutcome` (`types/search.ts`) | `searchService.search` |
| GET | `/api/ready-items` | public | `tag?`, `featured?` | `ReadyItem[]` (active only) | `readyItemsService.listLive` |
| GET | `/api/ready-items/[slug]` | public | none | `ReadyItem` | `readyItemsService.getLive` |
| GET | `/api/site` | public | none | `SiteContent` (`types/home.ts`): visible slides, contact, socials, active deals, promo page, open courses, photo defaults, featured ready items | `contentService.getSiteContent` |
| GET | `/api/delivery-options` | public | none | `DeliveryOption[]` + `rush: { rate, timing }` | `checkoutService.getOptions` |

`/api/site` replaces the localStorage store behind `useSiteContent()`. Better still, load it in the shop layout (Server Component) and pass it down through a context provider, so no client fetch is needed.

### 3.5 Checkout and payment

| Method | Path | Auth | Body / query | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/promo-codes/check` | public | `{ code, subtotal }` | `{ code, discount, label }` or 422 with the reason | `promoService.check` |
| POST | `/api/checkout` | public (guest or user) | `CheckoutInput` (below) | `{ order: PlacedOrder, payment: { reference, authorizationUrl } \| null }` | `checkoutService.placeOrder` |
| POST | `/api/orders/[number]/pay` | public | `{ phone }` (must match the order, for guests) or session | `{ reference, authorizationUrl }` | `paymentsService.startForOrder` |
| GET | `/api/orders/[number]/status` | public | `phone` | `{ status, paymentStatus }`: used by the confirmation page while it waits for payment | `ordersService.getPublicStatus` |
| GET | `/api/payments/paystack/callback` | public | `reference`, `trxref` | 302 to `/checkout?placed={number}` | `paymentsService.verify` |
| POST | `/api/webhooks/paystack` | Paystack signature | raw Paystack event | 200 | `paymentsService.handleWebhook` |

```ts
type CheckoutInput = {
  /* the cart lines; ignored when buyNow is set and the server cart is used for signed-in shoppers */
  lines?: CartLineInput[];
  /* "Buy now" sends one line and leaves the cart alone */
  buyNow?: boolean;
  customer: { name: string; phone: string; email?: string; business?: string };
  delivery: {
    method: "pickup" | "accra" | "outside";
    street?: string; city?: string; gps?: string; landmark?: string; // required unless pickup
  };
  rush: boolean;
  payment: "momo" | "card" | "cash"; // cash only with pickup
  promoCode?: string;
  notes?: string;
};
```

Payment flow:

1. `POST /api/checkout` saves the order with `payment_status = 'pending'`, then for `momo` or `card` asks Paystack to initialize a transaction and returns its `authorizationUrl`. For `cash` it returns `payment: null`.
2. The browser goes to the Paystack page. Paystack handles MoMo prompts and cards.
3. Paystack sends the shopper back to `/api/payments/paystack/callback?reference=…`. That route verifies the transaction with Paystack's API (never trusting the query string) and redirects to the confirmation screen.
4. Paystack also POSTs `charge.success` to `/api/webhooks/paystack`. The webhook is the source of truth: it checks the `x-paystack-signature` HMAC-SHA512, then marks the payment paid. Steps 3 and 4 can arrive in either order; both are idempotent on `payments.reference`.
5. If the shopper chose to pay after the artwork is confirmed (current checkout copy), staff send `POST /api/admin/orders/[number]/payment-link` and the customer pays through `/api/orders/[number]/pay`.

Webhook route:

```ts
// src/app/api/webhooks/paystack/route.ts
import { paymentsService } from "@/server/services/payments";

export async function POST(req: Request) {
  const raw = await req.text(); // the signature is over the raw body
  const signature = req.headers.get("x-paystack-signature") ?? "";
  const ok = await paymentsService.handleWebhook(raw, signature);
  return new Response(null, { status: ok ? 200 : 401 });
}
```

The webhook does not use `handle()`: there's no Origin header and no session.

Paystack is the suggested gateway because it supports Ghana MoMo (MTN, Telecel, AT) and cards in GHS. The scope agreement says one gateway "mutually agreed"; if it ends up being Hubtel or Flutterwave, only `paymentsService` and these three routes change.

### 3.6 Uploads

Files go straight from the browser to object storage with a presigned URL. They never pass through a route handler.

| Method | Path | Auth | Body | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/uploads` | public for `design_file`, staff for every other kind | `{ kind, filename, mimeType, size }` | `{ uploadId, uploadUrl, url, expiresIn }` | `uploadsService.createUpload` |
| POST | `/api/uploads/[id]/complete` | same caller | none | `{ id, url }` | `uploadsService.confirm` |

Limits follow `DesignUpload.tsx`: up to `MAX_FILES`, `MAX_IMAGE_MB` per picture or PDF, `MAX_VIDEO_MB` per video. Staff pictures are fitted in the browser first (`utils/imageFit.ts`; banner pictures keep their own shape and are only made smaller) and uploaded as JPEG/WebP.

### 3.7 Forms

| Method | Path | Auth | Body | Returns | Service |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/contact` | public | `{ name, email, phone?, subject, message }` | 201 `{ id }` | `formsService.sendContactMessage` |
| POST | `/api/training/applications` | public | `{ courseId, name, phone, email?, level, message? }` | 201 `{ id }`; 422 if the course is closed | `formsService.applyForTraining` |

Both forms can keep opening WhatsApp after the save succeeds, so nothing changes for the studio on day one.

---

## 4. Admin routes (`/api/admin/*`)

Every route here is **staff** unless marked **owner**. Each change is logged with the staff member's name where the table has a field for it (`order_events.actor_name`, `site_settings.updated_by`).

### 4.1 Sign-in and dashboard

| Method | Path | Body / query | Returns | Service |
| --- | --- | --- | --- | --- |
| POST | `/api/admin/auth/login` (public) | `{ email, password }` | `{ user: AdminSession }`; 403 for customer accounts | `authService.signInStaff` |
| GET | `/api/admin/dashboard` | none | `{ openOrders, newOrders, awaitingPayment, revenueThisWeek, productCount, draftCount, categoryCount, latestOrders: AdminOrder[] }` | `dashboardService.summary` |

Staff sign out with `POST /api/auth/logout`.

### 4.2 Orders

| Method | Path | Body / query | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/orders` | `status?` (comma list), `payment?`, `q?`, `from?`, `to?`, `limit?`, `offset?` | `AdminOrder[]` + page | `ordersService.listForAdmin` |
| GET | `/api/admin/orders/export` | same filters | CSV file | `ordersService.exportCsv` |
| GET | `/api/admin/orders/[number]` | none | `AdminOrder` with files, history and payments | `ordersService.getForAdmin` |
| PATCH | `/api/admin/orders/[number]` | `{ dueOn? }` | `AdminOrder` | `ordersService.updateDetails` |
| POST | `/api/admin/orders/[number]/status` | `{ status, note? }` | `AdminOrder`; 409 if the move isn't allowed | `ordersService.changeStatus` |
| POST | `/api/admin/orders/[number]/notes` | `{ note }` | `AdminOrder` (adds a history entry without changing status) | `ordersService.addNote` |
| POST | `/api/admin/orders/[number]/payments` | `{ method: "momo" \| "card" \| "cash", amount?, reference?, status?: "paid" \| "refunded" }` | `AdminOrder` | `paymentsService.recordManual` |
| POST | `/api/admin/orders/[number]/payment-link` | none | `{ reference, authorizationUrl, whatsappUrl }` | `paymentsService.createPaymentLink` |

`POST …/payments` is the "Mark as paid" button in `OrderDetail.tsx`. Refunds are recorded here too; money goes back through the Paystack dashboard, not this API.

### 4.3 Products

| Method | Path | Body / query | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/products` | `category?`, `status?`, `q?`, `limit?`, `offset?` | `AdminProduct[]` + page | `productsService.listForAdmin` |
| POST | `/api/admin/products` | `ProductInput` | `AdminProduct` (201) | `productsService.create` |
| POST | `/api/admin/products/bulk` | `{ action: "publish" \| "unpublish" \| "delete", codes: string[] }` | `{ changed: number }` | `productsService.bulk` |
| GET | `/api/admin/products/[code]` | none | `ProductEditorData`: product + photos + category options + every variation set | `productsService.getForEditor` |
| PATCH | `/api/admin/products/[code]` | `Partial<ProductInput>` | `AdminProduct` | `productsService.update` |
| DELETE | `/api/admin/products/[code]` | none | 204 | `productsService.remove` |

```ts
type ProductInput = {
  name: string;
  slug: string;
  categorySlug: string;
  groupSlug?: string;
  description: string;
  price: number;
  unitLabel: string;
  minQuantity?: number;
  tiers: { qty: number; discount: number }[]; // qty ascending, first qty = minQuantity, discount 0–0.9
  variationIds: string[];                     // in display order
  status: "published" | "draft";
  photos: { url: string; alt?: string }[];    // uploads already confirmed
  video?: { uploadId?: string; url?: string } | null; // confirmed product_video upload; null removes it, left out = unchanged
  art: ArtKind;
  color?: string;
  badges?: string[];
  highlights?: string[];                     // the Features list, up to 20 lines of 200 characters
  storyTitle?: string;
  story?: { title: string; body: string }[];
  specs?: { label: string; value: string }[];
  turnaround?: string;
};
```

### 4.4 Categories

| Method | Path | Body | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/categories` | none | `AdminCategory[]` with group product counts | `categoriesService.listForAdmin` |
| POST | `/api/admin/categories` | `CategoryInput` | `AdminCategory` (201) | `categoriesService.create` |
| PUT | `/api/admin/categories/order` | `{ slugs: string[] }` | 204 | `categoriesService.reorder` |
| GET | `/api/admin/categories/[slug]` | none | `AdminCategory` | `categoriesService.get` |
| PATCH | `/api/admin/categories/[slug]` | `Partial<CategoryInput>` | `AdminCategory` | `categoriesService.update` |
| DELETE | `/api/admin/categories/[slug]` | `{ moveProductsTo?: string }` | 204; 409 if it still has products and no target | `categoriesService.remove` |

```ts
type CategoryInput = {
  name: string; slug: string; title?: string; intro: string;
  art: ArtKind; color?: string; tone: string; image?: string; visible: boolean;
  bannerImage?: string | { uploadId: string } | null; bannerColor?: string | null;   // page banner; null removes it
  /* sections; an existing one keeps its slug as the key, so renaming doesn't lose its products */
  groups: { slug: string; name: string; allLabel?: string; moveProductsTo?: string }[];
};
```

### 4.5 Variations

| Method | Path | Body | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/variations` | none | `VariationSet[]` with `productCount` and `categories` | `variationsService.list` |
| POST | `/api/admin/variations` | `VariationInput` | `VariationSet` (201) | `variationsService.create` |
| GET | `/api/admin/variations/[id]` | none | `VariationSet` + the products using it | `variationsService.get` |
| PATCH | `/api/admin/variations/[id]` | `Partial<VariationInput>` | `VariationSet` | `variationsService.update` |
| DELETE | `/api/admin/variations/[id]` | none | 204; 409 with the product list if it's in use | `variationsService.remove` |

```ts
type VariationInput = {
  key?: string; // made from the name when left out
  name: string;
  display: "swatch" | "pill" | "card" | "shape" | "material" | "select";
  required: boolean;
  choices: {
    key?: string; label: string; detail?: string; hex?: string;
    priceDelta?: number; priceFactor?: number; recommended?: boolean;
    size?: { w: number; h: number };
  }[];
};
```

### 4.6 Ready-made store

| Method | Path | Body | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/ready-items` | none | `ReadyItem[]` (all, active or not) | `readyItemsService.listForAdmin` |
| POST | `/api/admin/ready-items` | `ReadyItemInput` | `ReadyItem` (201) | `readyItemsService.create` |
| PUT | `/api/admin/ready-items/order` | `{ ids: string[] }` | 204 | `readyItemsService.reorder` |
| GET | `/api/admin/ready-items/[id]` | none | `ReadyItem` | `readyItemsService.get` |
| PATCH | `/api/admin/ready-items/[id]` | `Partial<ReadyItemInput>` | `ReadyItem` | `readyItemsService.update` |
| DELETE | `/api/admin/ready-items/[id]` | none | 204 | `readyItemsService.remove` |

`ReadyItemInput` is `types/site.ts ReadyItem` without `id`; each size may carry its `id` so it is kept.

### 4.7 Home page, promotions, training, messages

| Method | Path | Body | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/hero-slides` | none | `HeroSlide[]` | `contentService.listSlides` |
| POST | `/api/admin/hero-slides` | `HeroSlide` without `id` (discriminated on `kind`) | `HeroSlide` (201) | `contentService.createSlide` |
| PUT | `/api/admin/hero-slides/order` | `{ ids: string[] }` | 204 | `contentService.reorderSlides` |
| GET / PATCH / DELETE | `/api/admin/hero-slides/[id]` | partial slide on PATCH | `HeroSlide` / 204 | `contentService.getSlide` / `updateSlide` / `deleteSlide` |
| GET | `/api/admin/promotions` | none | `PromoDeal[]` | `promotionsService.listDeals` |
| POST | `/api/admin/promotions` | `PromoDeal` without `id` | `PromoDeal` (201) | `promotionsService.createDeal` |
| PUT | `/api/admin/promotions/order` | `{ ids: string[] }` | 204 | `promotionsService.reorderDeals` |
| GET / PUT | `/api/admin/promotions/page` | `PromoPage` on PUT: `image` with `imageFit`, `imagePosition` and `fillColor` (background, `#rrggbb`) for the `/sale` header, `blockImage` with `blockPosition` for the home page block. A picture that is replaced or removed is deleted from storage once neither field uses it | `PromoPage` | `promotionsService.getPage` / `savePage` |
| GET / PATCH / DELETE | `/api/admin/promotions/[id]` | partial deal on PATCH | `PromoDeal` / 204 | `promotionsService.getDeal` / `updateDeal` / `deleteDeal` |
| GET / POST | `/api/admin/promo-codes` | `PromoCodeInput` on POST | `PromoCode[]` / `PromoCode` | `promoService.list` / `create` |
| PATCH / DELETE | `/api/admin/promo-codes/[id]` | partial input on PATCH | `PromoCode` / 204 | `promoService.update` / `remove` |
| GET / POST | `/api/admin/training` | `TrainingSession` without `id` on POST | `TrainingSession[]` / `TrainingSession` | `trainingService.list` / `create` |
| GET / PATCH / DELETE | `/api/admin/training/[id]` | partial on PATCH | `TrainingSession` / 204 | `trainingService.get` / `update` / `remove` |
| GET | `/api/admin/training/applications` | `courseId?`, `status?` | `TrainingApplication[]` | `trainingService.listApplications` |
| PATCH | `/api/admin/training/applications/[id]` | `{ status }` | `TrainingApplication` | `trainingService.setApplicationStatus` |
| GET | `/api/admin/messages` | `status?` | `ContactMessage[]` | `formsService.listMessages` |
| PATCH | `/api/admin/messages/[id]` | `{ status }` | `ContactMessage` | `formsService.setMessageStatus` |

Promo codes, training applications and contact messages have no admin screens yet. The routes are listed so the tables have a way in; build the screens only if EmphasisGH asks, since they are new work under section 7 of the scope agreement.

### 4.8 Settings, delivery and staff

| Method | Path | Body | Returns | Service |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/settings` | none | every `SiteSettings` key, with defaults filled in | `settingsService.getAll` |
| PUT | `/api/admin/settings/[key]` | the value for that key: `contact`, `socials`, `promo_page`, `photo_defaults`, `rush_order` | the saved value | `settingsService.save` |
| DELETE | `/api/admin/settings/[key]` | none | the default value (the "Reset" button in `SaveBar`) | `settingsService.reset` |
| GET | `/api/admin/delivery-options` | none | `DeliveryOption[]` (all, active or not) | `checkoutService.listOptionsForAdmin` |
| PATCH | `/api/admin/delivery-options/[id]` | `{ label?, timing?, fee?, active? }` | `DeliveryOption` | `checkoutService.updateOption` |
| GET | `/api/admin/staff` (**owner**) | none | staff accounts | `staffService.list` |
| POST | `/api/admin/staff` (**owner**) | `{ name, email, role: "staff" \| "owner" }` | the account; a set-password email is sent | `staffService.invite` |
| PATCH | `/api/admin/staff/[id]` (**owner**) | `{ name?, role?, disabled? }` | the account | `staffService.update` |

---

## 5. Wiring the existing UI to the API

What each localStorage stand-in becomes. The hooks keep their names and return shapes, so components change little.

| Today | Becomes |
| --- | --- |
| `utils/session.ts` + `useSession()` | `GET /api/auth/session` on load; `AuthForm` posts to `/api/auth/login` or `/sign-up`; sign-out posts `/api/auth/logout`. After sign-in, call `/api/cart/merge` and `/api/account/favourites/merge`. |
| `utils/adminSession.ts` + `useAdmin()` | `AdminLoginForm` posts to `/api/admin/auth/login`. The admin layout reads the viewer on the server and redirects non-staff. |
| `utils/cart.ts` + `useCart()` | Guests: unchanged (localStorage), with prices from `/api/cart/quote`. Signed in: `/api/cart/*`. |
| `utils/buyNow.ts` | Unchanged in the browser; checkout sends that one line with `buyNow: true`. |
| `utils/favourites.ts` | Guests: unchanged. Signed in: `/api/account/favourites`. |
| `utils/siteContent.ts` + `useSiteContent()` | Read on the server in the shop layout (`contentService.getSiteContent`). Admin editors save through `/api/admin/hero-slides`, `/promotions`, `/training`, `/ready-items`, `/settings/[key]`. |
| `utils/adminVariations.ts` | `/api/admin/variations` |
| `utils/admin.ts` (`adminProducts`, `adminCategories`, `adminOrders` …) | Admin pages call the services directly on the server; editors save through `/api/admin/*`. |
| `CheckoutView.tsx` `onSubmit` (random order number) | `POST /api/checkout`, then go to `authorizationUrl` or show the confirmation. |
| `PromoCode.tsx` | `POST /api/promo-codes/check` |
| `ContactForm.tsx`, `TrainingView.tsx` | `POST /api/contact`, `POST /api/training/applications`, then open WhatsApp as now. |
| `DesignUpload.tsx`, `ImagePicker.tsx`, `ProductEditor.tsx` photos | `POST /api/uploads` → PUT the file to `uploadUrl` → `POST /api/uploads/[id]/complete`; save the returned `id` / `url`. |
| `OrderDetail.tsx` status, note, mark paid | `/api/admin/orders/[number]/status`, `/notes`, `/payments` |
| `OrdersView.tsx` (account), `DesignsView.tsx` | Server-rendered from `ordersService.listForCustomer` / `accountService.listDesigns`; delete via `DELETE /api/account/designs/[id]`. |

---

## 6. Environment variables

```bash
DATABASE_URL=
APP_URL=https://emphasisgh.com           # used for callback URLs and the Origin check
SESSION_COOKIE_NAME=emf_session

PAYSTACK_SECRET_KEY=sk_live_…            # server only
PAYSTACK_PUBLIC_KEY=pk_live_…            # only if Paystack Inline is used in the browser

STORAGE_BUCKET=
STORAGE_ENDPOINT=                        # R2/S3 endpoint
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
STORAGE_PUBLIC_URL=                      # base URL files are served from

EMAIL_FROM=orders@emphasisgh.com         # password reset, staff invites, order confirmation
EMAIL_API_KEY=                           # Resend / Postmark / SMTP
SMS_API_KEY=                             # optional: "text me when my order is ready"
```
