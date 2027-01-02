# EmphasisGH: UI data plan (pages → TanStack Query → services)

This plan maps every page and its interactive parts to the service classes in [03-api-services.md](03-api-services.md), and says how TanStack Query holds the data in the browser. It follows [02-api-routes.md](02-api-routes.md) §5, "Wiring the existing UI to the API". Where that table and this doc disagree, this doc is newer.

**Status: built** (steps 1–6 of §7). Every page and component that calls a service goes through TanStack Query, `npx tsc --noEmit` is clean and `yarn build` passes. Where the code differs from this plan, the code is right:

- `useSession()` returns `{ user, isPending }`. Shopper and admin write hooks live in `src/hooks/useSignIn.ts`, `useSignOut.ts`, `useCartActions.ts`, `useCheckout.ts`, `useAdminOrders.ts`, `useAdminCatalog.ts` and `useAdminContent.ts`.
- Site content uses `staleTime: "static"`, because `Infinity` reads the clock during prerender. `invalidateQueries(["site"])` therefore does not refetch it; use `resetQueries` to refresh a browser copy at once.
- Sign-out clears every query except `["site"]` (`clearPrivateQueries` in `src/utils/queryCache.ts`).
- Admin pages use `useQuery` with inline skeletons rather than `useSuspenseQuery`. The sidebar link list reads the URL inside its own `<Suspense>`.
- The design upload kind is `design_file`. Device cart lines now carry `kind`, `selection`, `sizeId` and `fileIds` for the quote and the sign-in merge.
- Training has no reorder route, so its move arrows are hidden.
- Not done yet: the step 7 clean-up of unused device stores, a "Pay now" link on unpaid account orders, and paging past 200 rows in the admin product and order lists.

> The approach follows the TanStack Query guide that ships with this Next.js version: `node_modules/next/dist/docs/01-app/02-guides/client-side-data-fetching/tanstack-query.md`. Two points from it shape this plan:
> 1. With `cacheComponents: true`, TanStack's own `dehydrate()` reads the clock during prerender and fails. Server-provided data therefore goes through a hand-built hydrate helper (§3.4).
> 2. Client Components are prerendered too. Any component that calls a query hook during the first render must sit inside a `<Suspense>` boundary.

---

## 1. How the pieces fit

```
Server Component (page/layout) ──► src/app/api/_lib readers ("use cache" + cacheTag) ──► HTML
        │                                                                             │
        └─ optional: hydrate() ──► <HydrationBoundary> ──┐                            │
                                                         ▼                            ▼
Client Component ──► hook in src/hooks ──► queryOptions in src/queries ──► service in src/services ──► /api route
                                   └─ useMutation ──► service method ──► setQueryData / invalidateQueries
```

Each page falls into one of three kinds:

| Kind | Pages | Where data comes from | TanStack's role |
| --- | --- | --- | --- |
| **A. Public content** | home, shop, category, product, ready-made, sale, training, contact, search | Server Components read the cached `_lib` readers directly, which keeps the pages fast and indexable. | Only the interactive parts: cart, favourites, account menu, forms, uploads. Site content (contact, socials, slides, deals) is hydrated once in the shop layout, so the existing `useSiteContent()` callers keep working. |
| **B. Shopper state** | cart, checkout, account/*, auth/* | The browser, after hydration. These depend on cookies, so prefetching them on the server would make every page dynamic. | Owns the data: queries, mutations and cache updates. |
| **C. Admin** | admin/* | The browser. The pages are static shells behind `proxy.ts` and the staff check. | Owns the data: lists, details, editors, optimistic toggles and reordering. |

---

## 2. Rules

1. **Components don't call services for reads.**
   - They use a hook from `src/hooks`, which uses a `queryOptions` contract from `src/queries`.
   - Mutations also go through hooks (`useMutation`). A hook may call a service directly only for one-off actions with no cache, such as a CSV export or a WhatsApp link.
2. **One contract file per area in `src/queries/`.**
   - Each file holds the key factory plus the `queryOptions` builders.
   - No React, no `server-only`, no `@/db`. A Server Component can then import the same key to hydrate it, as the Next guide requires.
3. **Types stay in `src/types`** (the rule from the last refactor).
   - Hook return types and filter shapes go in `src/types/queries.ts`.
   - `src/queries` and `src/hooks` hold no `type` or `interface` declarations.
4. **Errors.**
   - Services already `try/catch` and throw `errorManager.handle(...)`, so `error` in a query or mutation is always an `ApiError`. Don't log it again.
   - For form submits, call `await mutation.mutateAsync(input)` inside your own `try/catch`. This matches the existing style. Show `errorManager.message(err)` and map `err.fields` to inputs.
   - For reads, render `query.error` inline, as the pages already do with their empty states.
5. **Retries.**
   - Queries retry only when `err.retryable` (network, rate limit, payment provider, internal), at most twice.
   - Mutations never retry.
   - A `needsSignIn` error anywhere sets the session query to `null` (§3.1).
6. **After a write:**
   - If the response is the new value (most routes return the updated row or cart), put it in the cache with `setQueryData`.
   - If the write affects other lists, also call `invalidateQueries` on their keys.
   - §6 lists both for every mutation.
7. **Optimistic updates only where a click must feel instant:**
   - the favourite heart;
   - the cart quantity stepper;
   - admin publish, visibility and featured switches;
   - drag-reordering.

   Each one keeps the previous value in `onMutate` and restores it in `onError`.
8. **Suspense.**
   - Every component that calls a query hook during its first render sits under a `<Suspense>` boundary. Most pages already have one, with a skeleton.
   - The Navbar's `AccountMenu` and `CartButton` need their own small boundary, with the icon as fallback.
9. **Never import a service or a hook in a Server Component.** Server Components use `_lib` readers, as 03 §1.3 says.

---

## 3. Setup (files to create)

### 3.1 `src/queries/client.ts`: QueryClient factory and defaults

```ts
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isApiError } from "@/services";
import { sessionKeys } from "./auth";

export function makeQueryClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (err) => {
        if (isApiError(err) && err.needsSignIn) client.setQueryData(sessionKeys.current, null);
      },
    }),
    mutationCache: new MutationCache({
      onError: (err) => {
        if (isApiError(err) && err.needsSignIn) client.setQueryData(sessionKeys.current, null);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false, // admin lists that should refresh on focus turn it back on
        retry: (count, err) => isApiError(err) && err.retryable && count < 2,
      },
      mutations: { retry: false },
    },
  });
  return client;
}

let browserClient: QueryClient | undefined;
export function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient(); // a fresh client for each server render
  return (browserClient ??= makeQueryClient());
}
```

### 3.2 `src/components/providers/QueryProvider.tsx`

```tsx
"use client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { getQueryClient } from "@/queries/client";
import type { QueryProviderProps } from "@/types/queries";

export default function QueryProvider({ children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
```

### 3.3 Root layout

`src/app/layout.tsx` wraps `{children}` inside `<body>` with `<QueryProvider>`. Both the shop and admin need it, and `auth/` too. The provider is a Client Component; the layout stays a Server Component.

### 3.4 `src/app/api/_lib/hydrate.ts`: prerender-safe hydration (server only)

This is copied from the Next guide's "prerenderable hydration state" helper. The timestamp is cached under the same tags as the data, so it moves forward only when an admin write calls `invalidate()`:

```ts
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { defaultShouldDehydrateQuery, QueryClient, type DehydratedState } from "@tanstack/react-query";
import type { HydratedQuery } from "@/types/queries";
import type { Tag } from "@/types/api/cache";

async function hydratedAt(tags: Tag[]) {
  "use cache";
  cacheTag(...tags);
  cacheLife("max");
  return Date.now();
}

export async function hydrate(queries: HydratedQuery[], tags: Tag[]): Promise<DehydratedState> {
  const updatedAt = await hydratedAt(tags);
  const client = new QueryClient();
  for (const q of queries) client.setQueryData(q.queryKey, q.data, { updatedAt });
  return {
    mutations: [],
    queries: client
      .getQueryCache()
      .getAll()
      .filter((q) => defaultShouldDehydrateQuery(q))
      .map((q) => ({ dehydratedAt: updatedAt, queryHash: q.queryHash, queryKey: q.queryKey, state: q.state })),
  };
}
```

It lives in `_lib`, not in a new server folder: `_lib` is where shared server helpers belong in this project.

### 3.5 `src/types/queries.ts`

This file holds the types for the plan:
- `QueryProviderProps` and `HydratedQuery` (`{ queryKey: QueryKey; data: unknown }`);
- the hook results `UseCartResult`, `UseFavouritesResult` and `UseSessionResult`;
- the admin list filters, if they differ from the service filters.

---

## 4. Query keys and contracts (`src/queries/*`)

Keys are arrays that start with the area, so one `invalidateQueries({ queryKey: ["admin", "orders"] })` clears every list and detail in that area.

| File | Key | `queryFn` (service) | `staleTime` | Seeded from server? |
| --- | --- | --- | --- | --- |
| `auth.ts` | `["auth", "session"]` | `authService.getSession(signal)` | 5 min | no (depends on cookies) |
| `site.ts` | `["site"]` | `catalogService.getSiteContent()` | `Infinity` | **yes**, in the shop layout, tags `site` + `ready` |
| `catalog.ts` | `["catalog", "menu"]` | `catalogService.getMenu()` | 10 min | not needed: the Navbar renders on the server |
| | `["catalog", "product", category, item]` | `catalogService.getProduct(c, i)` | 10 min | only if a client part needs it (none today) |
| | `["catalog", "search", params]` | `catalogService.search(params, signal)` | 1 min | not used; search stays server-rendered (§5.1) |
| | `["delivery"]` | `catalogService.getDeliveryOptions()` | 10 min | yes, on checkout and product pages, tag `delivery` |
| `ready.ts` | `["ready", "list", filter]`, `["ready", "item", slug]` | `catalogService.listReadyItems` / `getReadyItem` | 10 min | not needed: the pages render on the server |
| `cart.ts` | `["cart"]` | `cartService.get()` (signed in) | 30 s | no |
| | `["cart", "quote", lines]` | `cartService.quote(lines, signal)` (guests, checkout) | 30 s, `placeholderData: keepPreviousData` | no |
| `favourites.ts` | `["favourites"]` | `favouritesService.list()` (signed in) | 5 min | no |
| `account.ts` | `["account", "orders"]`, `["account", "orders", number]` | `accountService.listOrders` / `getOrder` | 1 min | no |
| | `["account", "designs"]` | `accountService.listDesigns()` | 5 min | no |
| `checkout.ts` | `["orders", "status", number]` | `checkoutService.getOrderStatus(number, phone, signal)` | 0, polled (§5.3) | no |
| `admin.ts` | `["admin", "dashboard"]` | `adminDashboardService.getSummary()` | 30 s, refetch on focus | no |
| | `["admin", "orders", "list", filter]` / `["admin", "orders", "detail", number]` | `adminOrdersService.list` / `get` | 30 s, refetch on focus | no |
| | `["admin", "products", "list", filter]` / `["admin", "products", "detail", code]` | `adminProductsService.list` / `get` | 1 min | no |
| | `["admin", "categories"]` | `adminCategoriesService.list()` | 5 min | no |
| | `["admin", "variations", "list"]` / `["admin", "variations", "detail", id]` | `adminVariationsService.list` / `get` | 5 min | no |
| | `["admin", "ready-items" \| "hero-slides" \| "promotions" \| "training", "list"]` and `[…, "detail", id]` | `OrderedCollectionService.list` / `get` | 5 min | no |
| | `["admin", "promotions", "page"]` | `adminPromotionsService.getPage()` | 5 min | no |
| | `["admin", "settings"]` | `adminSettingsService.getAll()` | 5 min | no |

Example contract:

```ts
// src/queries/cart.ts
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { cartService } from "@/services";
import type { CartLineInput } from "@/types/services";

export const cartKeys = {
  all: ["cart"] as const,
  quote: (lines: CartLineInput[]) => ["cart", "quote", lines] as const,
};

export const cartQueries = {
  server: () => queryOptions({ queryKey: cartKeys.all, queryFn: () => cartService.get(), staleTime: 30_000 }),
  quote: (lines: CartLineInput[]) =>
    queryOptions({
      queryKey: cartKeys.quote(lines),
      queryFn: ({ signal }) => cartService.quote(lines, signal),
      enabled: lines.length > 0,
      staleTime: 30_000,
      placeholderData: keepPreviousData,
    }),
};
```

For the four ordered collections, `admin.ts` exports one factory that takes a service and a key name, and returns `{ keys, list(), detail(id) }`. This mirrors `OrderedCollectionService`.

The `detail(id)` options use `initialData` from the list cache, `getQueryData(keys.list)?.find(x => x.id === id)`, so opening an editor from the list shows at once.

---

## 5. Page-by-page map

The columns below:
- **Render**: what the page file does.
- **Queries**: hooks reading TanStack.
- **Mutations**: hook action → service method → cache update.

### 5.1 Storefront: public pages (kind A)

| Page | Render | Queries | Mutations |
| --- | --- | --- | --- |
| **Shop layout** `(shop)/layout.tsx` | Server: `Navbar` gets `getMenu()` and six `searchStarters` as props, replacing `CATEGORIES` and `NAV_CATEGORIES`. The layout awaits `getSiteContent()` plus `hydrate([{ queryKey: ["site"], data }], [TAGS.site, TAGS.ready])`, and wraps children in `<HydrationBoundary>`. | `useSiteContent()` is rewritten on top of `useSuspenseQuery(siteQueries.content())`, with the same return shape. `Footer`, `FooterContact`, `FooterQuote` and `SocialIcons` keep calling it unchanged. `AccountMenu` uses `useSession()`; `CartButton` uses `useCart().count`. | `AccountMenu` sign out → `authService.logout` → set session to `null`, `removeQueries(["cart"], ["favourites"], ["account"])` → `router.refresh()` |
| **Home** `/` | Server: static sections | `HeroSlider`, `ReadyToBuy` and `Bestsellers` read `useSiteContent()` (slides, deals, ready items). `FavouriteButton` uses `useFavourites()`. | Favourite toggle (§5.4) |
| **All products** `/shop` | Server: `getMenu()` replaces `CATEGORIES` and `allProductParams` | none | none |
| **Category** `/shop/[category]` | Server: `getMenu()` for the category and its items. If the menu shape is too thin for the page, add a cached category reader to `_lib/catalog.ts`. `generateStaticParams` comes from the menu. | `FavouriteButton` on each card | Favourite toggle |
| **Product** `/shop/[category]/[item]` | Server: `getProductPage(category, item)` and `getDeliveryOptions()`, both cached. `generateStaticParams` comes from the menu. Unknown pages → `notFound()`. | `ProductConfigurator` works the price out locally from the product it's given (`utils/pricing`), so no query. `FavouriteButton` | `ProductConfigurator`:<ul><li>Add to cart → `useCartActions().add(line)` (§5.4).</li><li>Buy now → `setBuyNow(line)` (still kept on the device) → `/checkout?buy=1`.</li></ul>`DesignUpload` → `useUpload("design")` (§5.5); the returned upload ids go in the cart line. |
| **Ready-made list** `/ready-made` | Server: the page can stay as is. `ReadyMadeView` reads the hydrated `useSiteContent()` ready items and filters by tag on the client. | `useSiteContent()` | none |
| **Ready-made item** `/ready-made/[slug]` | Server: `getLiveReadyItem(slug)` replaces `READY_ITEMS`. `generateStaticParams` comes from `listLiveReadyItems()`. | none (the item comes from props) | `ReadyItemView` add to cart / buy now, as on the product page |
| **Deals** `/sale` | Server shell | `SaleView` reads `useSiteContent()` (deals, promo page) | none |
| **Search** `/search` | Server, as today: `search({ q, category, sort })` from `_lib/catalog` replaces `searchProducts` over sample data. Filters are links, so the page works without JavaScript. | none on the page itself. The navbar's `SearchForm` opens a drop-down: popular searches and six products from `listShopCategories()` (passed down by the shop layout), then live matches from `catalogQueries.search`, 250 ms after typing stops. A last word under 3 letters is left out until it is longer. | none |
| **Contact** `/contact` | Server shell | `ContactDetails`, `FindUs` and `ContactForm` read `useSiteContent()` | `ContactForm` → `useMutation(formsService.sendContact)` → on success, open WhatsApp as now. Field errors come from `err.fields`. |
| **Training** `/training` | Server shell | `TrainingView` reads courses from `useSiteContent()` | Apply → `useMutation(formsService.applyForTraining)` → then WhatsApp |

### 5.2 Storefront: shopper pages (kind B)

| Page | Render | Queries | Mutations |
| --- | --- | --- | --- |
| **Sign in / sign up** `/auth/login`, `/auth/sign-up` | Static shell | none | `AuthForm` → `authService.login` / `signUp` → the sign-in sequence (§5.6) → `router.replace(next ?? "/account")` |
| **Forgot / reset password** (pages still to build) | Static shell; the reset page reads `?token=` inside Suspense | none | `authService.forgotPassword` (always shows "check your email"), `authService.resetPassword` → sign-in page |
| **Profile** `/account/profile` | Static shell, behind `proxy.ts` | `useSession()`. The session is the profile (`PublicUser`), so there's no separate profile query. | <ul><li>Save → `accountService.updateProfile` → `setQueryData(["auth","session"], user)`.</li><li>Change password → `authService.changePassword`; no cache change.</li><li>Delete account → `accountService.deleteAccount` → `queryClient.clear()` → `/`.</li></ul> |
| **My orders** `/account/orders` | Static shell | `useQuery(accountQueries.orders())` replaces `SAMPLE_ACCOUNT`; `AccountSkeleton` while pending | none. The "Pay now" link on an unpaid order goes to the pay flow (§5.3). |
| **Saved designs** `/account/designs` | Static shell | `useQuery(accountQueries.designs())` | Remove → `accountService.removeDesign(id)`, optimistically filtered out of `["account","designs"]` |
| **Favourites** `/account/favourites` (open to guests) | Static shell | `useFavourites()`: from the server when signed in, from the device for guests | Remove → favourite toggle |
| **Cart** `/account/cart` (open to guests) | Server: `getDeliveryOptions()` and the WhatsApp number come from site content, replacing `DELIVERY_OPTIONS` and `CONTACT` | `useCart()`: lines, prices, `problems` from the quote (show "price changed" or "no longer available" next to a line) | <ul><li>Quantity → `useCartActions().setQuantity` (optimistic).</li><li>Remove → `.remove`.</li><li>`PromoCode` → `useMutation(checkoutService.checkPromo(code, subtotal))`; the result is kept in component state and passed on to checkout.</li></ul> |
| **Checkout** `/checkout` | Server: `getDeliveryOptions()` (delivery prices plus rush order) replaces `DELIVERY_OPTIONS` and `RUSH_ORDER`. `CheckoutView` stays under Suspense, because it reads `?buy` and `?placed`. | <ul><li>Lines: `useCart()`, or the buy-now line.</li><li>Summary: `cartQueries.quote(lines)`, so the totals shown are the server's.</li><li>Prefill: `useSession()`.</li><li>On return: `checkoutQueries.status(number)` (§5.3).</li></ul> | `placeOrder`, `payOrder` and `checkPromo` (§5.3) |

### 5.3 Checkout and payment flow

1. **Place the order.** `const place = useMutation({ mutationFn: checkoutService.placeOrder })`. In `onSubmit`, run `await place.mutateAsync(input)` inside `try/catch`.
   - A `VALIDATION` error maps `err.fields` onto the form. One case is "Add an email address to pay online", raised when Paystack is chosen and there's no email.
2. **On success:**
   - Clear the cart. Signed in: `setQueryData(["cart"], empty)`. Guest: `clearCart()`. Buy now: `setBuyNow(null)`.
   - Invalidate `["account","orders"]`.
   - If `payment` is set: save `{ number, phone }` to `sessionStorage` (guests need the phone to check the status), then `window.location.assign(payment.authorizationUrl)`.
   - If `paymentError` is set: show the order with a "Try payment again" button → `useMutation(checkoutService.payOrder(number, { phone, email }))` → redirect.
   - Cash, pickup and other offline methods: show the confirmation at once.
3. **Coming back from Paystack.** The callback route redirects to `/checkout?placed=EMF-…`.
   - `CheckoutView` sees `placed` and renders the confirmation with `useQuery(checkoutQueries.status(number, savedPhone))`, using `refetchInterval: (q) => q.state.data?.paymentStatus === "pending" ? 2000 : false`.
   - Polling stops after about 2 minutes; then show "We're still confirming your payment" plus a WhatsApp link.
   - `checkoutService.waitForPayment` stays for code outside React. The page uses the polling query instead, so the polling is cancelled when the component unmounts.
4. **Promo code.** `checkPromo` is a mutation (it runs when the user presses Apply), not a query. Its result is sent as `promoCode` in the checkout input; the server prices it again.

### 5.4 Shared shopper hooks (replacing the device-only stores)

These keep their names and return shapes, so most components change only their imports.

| Hook | Signed in | Guest |
| --- | --- | --- |
| `useSession()` | `useQuery(sessionQueries.current())` → `{ user, isPending }` | the same query returns `null` |
| `useCart()` | `useQuery(cartQueries.server())` → `{ lines, subtotal, count }` | device lines (the `utils/cart` store as today) plus `useQuery(cartQueries.quote(lines))` for trusted prices and `problems` |
| `useCartActions()` | `add` / `setQuantity` / `remove` / `clear` → `cartService.addLine` / `setQuantity` / `removeLine` / `clear` → `setQueryData(["cart"], cartView)`. `setQuantity` is optimistic. | the same functions write to the device store; the quote key changes with the lines, so prices refresh by themselves |
| `useFavourites()` | `useQuery(favouritesQueries.list())`; `toggle(productId)` → `favouritesService.add` / `remove`, optimistic on `["favourites"]` | device ids, as today |
| `useBuyNow()` | unchanged (kept on the device for this tab only) | unchanged |
| `useSiteContent()` / `useLoadedSiteContent()` | `useSuspenseQuery(siteQueries.content())` on hydrated data, merged with `SITE_DEFAULTS` as today | the same |
| `useAdminSession()` | `useSession()` limited to `role` staff/owner, mapped to the existing `AdminSession` shape | not applicable |

### 5.5 Uploads: `useUpload(kind)`

- **The hook:** a `useMutation` around `uploadService.uploadFile(kind, file, { onProgress, signal })`. It keeps `progress` in state and an `AbortController` in a ref, so `cancel()` aborts the upload. An `ABORTED` error is not shown as a failure.
- **Upload kinds:**
  - `DesignUpload` (`kind: "design"`) supports several files with a progress bar for each.
  - `ImagePicker` and the `ProductEditor` photos use the admin image kinds. The `ProductEditor` video uses `product_video`; it uploads on save and plays in `ProductConfigurator` after the photos. `CategoryForm` uses `category_image` for both the category picture and the page banner (1920 × 400).
- **Nothing is cached.** The returned `{ id, url }` is stored in the form state of the line or editor that owns it.

### 5.6 Sign-in and sign-out sequences

**Sign in** (customer):
1. `login` / `signUp` succeeds → `setQueryData(["auth","session"], user)`.
2. If the device cart has lines → `cartService.mergeFromDevice(lines)` → `setQueryData(["cart"], result.cart)` → clear the device cart.
3. If there are device favourites → `favouritesService.mergeFromDevice(ids)` → `setQueryData(["favourites"], items)` → clear the device ids.
4. `router.replace(next)`.

Steps 2 and 3 live in one `useSignIn()` hook, so `AuthForm` and checkout's "sign in to continue" share them.

**Staff sign in:** `authService.staffLogin` → `invalidateQueries(["auth","session"])` → `/admin`.

**Sign out** (both): `authService.logout` → `queryClient.clear()` → `router.replace("/")` or `/admin/login`.

### 5.7 Admin (kind C)

Every admin page is a static shell. The data loads in the browser under the existing Suspense skeletons (`EditorSkeleton` and the pulse blocks). The `utils/admin.ts` sample readers and `generateStaticParams` go away; the `[id]` pages render on request.

Editors follow one pattern:
- Load with `useQuery(detail)`.
- Keep form state in the component, initialised from `data`. The form is keyed by `id`, so switching records resets it.
- `SaveBar`'s dirty and discard logic stays as it is.
- Save → `mutateAsync` in `try/catch` → `setQueryData(detail, saved)` + `invalidateQueries(list)`.
- `?added=1` stays after a create: `router.replace(\`/admin/…/${id}?added=1\`)`.

| Page | Queries | Mutations → cache |
| --- | --- | --- |
| **Shell** `admin/(panel)/layout.tsx` | `AdminShell` uses `useAdminSession()`. With no staff session it shows `AdminSignedOut`; `proxy.ts` already redirects. | Sign out (§5.6) |
| **Sign in** `/admin/login` | none | `AdminLoginForm` → `authService.staffLogin` (§5.6) |
| **Dashboard** `/admin` | `adminQueries.dashboard()` replaces the `adminOrders()`, `adminProducts()` and `adminCategories()` props | none |
| **Orders** `/admin/orders` | `adminQueries.orders.list(filter)`. `filter` comes from `?status=` and `?payment=` (`useSearchParams`), with `placeholderData: keepPreviousData` so the table doesn't blank when a filter changes. Hovering a row prefetches its detail. | Export CSV → `adminOrdersService.exportCsv(filter)` (no cache) |
| **Order detail** `/admin/orders/[id]` (`id` = order number) | `adminQueries.orders.detail(number)` | `changeStatus`, `setDueDate`, `addNote` and `recordPayment` each return the order → `setQueryData(detail)` + invalidate `["admin","orders","list"]` and `["admin","dashboard"]`. `createPaymentLink(number, email?)` → no cache; show the link and open `whatsappUrl`. |
| **Products** `/admin/products` | `adminQueries.products.list(filter)` + `adminQueries.categories()` for the category filter | Publish switch → `update(code, { status })`, optimistic on the list. Bulk → `bulk(action, codes)` → invalidate `["admin","products"]`. Delete → `remove(code)` → invalidate. |
| **Product editor** `/admin/products/[id]` (`id` = product code) | `adminQueries.products.detail(code)` returns `{ product, categories, variations }` in one call | Save → `update` returns `AdminProductDetail` → write it into `detail.product` + invalidate the list and `["catalog"]`. Delete → `remove` → `/admin/products`. Photos → `useUpload`. |
| **New product** `/admin/products/new` | `adminQueries.categories()` + `adminQueries.variations.list()` | `create` → `setQueryData(detail(code))` → `replace(…?added=1)` |
| **Categories** `/admin/categories` | `adminQueries.categories()` | `create` / `update` (visible switch, optimistic) / `reorder(slugs)` (optimistic) / `remove(slug, moveProductsTo)` → each invalidates `["admin","categories"]` and `["admin","products"]` |
| **Variations** `/admin/variations` | `adminQueries.variations.list()`; `detail(id)` when a set is opened | `create` / `update` / `remove`. A 409 on delete shows the products that use the set (`err.fields.products`, a comma-separated string). Each invalidates `["admin","variations"]` and `["admin","products","detail"]`. |
| **Products for sale** `/admin/ready-made`, `/[id]`, `/new` | the ordered-collection list and detail for `ready-items` (`ReadyItemsList`, `ReadyItemEditor`) | `create` / `update` / `reorder` (optimistic) / `remove` → list and detail + `["site"]` |
| **Home page slides** `/admin/home-page`, `/[id]`, `/new?kind=` | ordered collection `hero-slides` (`SlidesList`, `SlideEditor`) | the same pattern + `["site"]` |
| **Promotions** `/admin/promotions`, `/[id]`, `/new` | ordered collection `promotions` + `adminQueries.promotionsPage()` (`PromotionsList`, `DealEditor`) | deals: the same pattern. Promo page text → `adminPromotionsService.savePage` → `setQueryData(page)`. Each also invalidates `["site"]`. |
| **Training** `/admin/training`, `/[id]`, `/new` | ordered collection `training` (`TrainingList`, `TrainingItemEditor`) | the same pattern + `["site"]` |
| **Contact & social** `/admin/settings` | `adminQueries.settings()` replaces `useLoadedSiteContent()` | `adminSettingsService.save(key, value)` / `reset(key)` → patch that key in `["admin","settings"]` + invalidate `["site"]` |

Invalidating `["site"]` in admin mutations only matters when the same browser also has the shop open. The server cache is cleared by the route's own `invalidate()`.

**Services with no screen yet:** promo codes, contact messages, training applications, staff and delivery-option editing. Their contracts (`["admin","promo-codes"]`, `["admin","messages",filter]`, `["admin","training","applications",filter]`, `["admin","staff"]`, `["admin","delivery"]`) are listed here so the keys are settled before those pages are built.

---

## 6. Mutation → cache index

| Mutation (service method) | `setQueryData` | `invalidateQueries` |
| --- | --- | --- |
| `authService.login` / `signUp` | `["auth","session"]` | then merge (§5.6) |
| `authService.staffLogin` | none | `["auth","session"]` |
| `authService.logout`, `accountService.deleteAccount` | none | `queryClient.clear()` |
| `accountService.updateProfile` | `["auth","session"]` | none |
| `accountService.removeDesign` | `["account","designs"]` (optimistic) | none |
| `cartService.addLine` / `setQuantity` / `removeLine` / `clear` / `mergeFromDevice` | `["cart"]` | none |
| `favouritesService.add` / `remove` / `mergeFromDevice` | `["favourites"]` (optimistic for add and remove) | none |
| `checkoutService.placeOrder` | `["cart"]` (empty) | `["account","orders"]` |
| `checkoutService.payOrder` / `checkPromo` | none | none |
| `formsService.*`, `uploadService.uploadFile` | none | none |
| `adminOrdersService.changeStatus` / `setDueDate` / `addNote` / `recordPayment` | `["admin","orders","detail",n]` | `["admin","orders","list"]`, `["admin","dashboard"]` |
| `adminProductsService.create` / `update` | `["admin","products","detail",code]` | `["admin","products","list"]`, `["admin","dashboard"]` |
| `adminProductsService.bulk` / `remove` | none | `["admin","products"]`, `["admin","dashboard"]` |
| `adminCategoriesService.*` | `["admin","categories"]` (optimistic for reorder and switches) | `["admin","products"]` |
| `adminVariationsService.*` | none | `["admin","variations"]`, `["admin","products","detail"]` |
| ordered collections `create` / `update` / `reorder` / `remove` | the detail, and the list for reorder (optimistic) | the list, `["site"]` |
| `adminPromotionsService.savePage` | `["admin","promotions","page"]` | `["site"]` |
| `adminSettingsService.save` / `reset` | `["admin","settings"]` | `["site"]` |

---

## 7. Build order

1. **Groundwork:** `src/queries/client.ts`, `QueryProvider` in the root layout, `_lib/hydrate.ts`, `src/types/queries.ts`. Check that `yarn build` still prerenders.
2. **Session and site content:** `src/queries/{auth,site}.ts`; rewrite `useSession`, `useAdminSession` and `useSiteContent`; add the shop layout hydration; `AuthForm`, `AdminLoginForm` and sign out.
3. **Cart, favourites and checkout:** `src/queries/{cart,favourites,checkout}.ts`, `useCart`, `useCartActions`, `useFavourites`, `useSignIn`; `PromoCode`; `CheckoutView` place, pay and return flow.
4. **Account, forms and uploads:** orders, designs, profile; `ContactForm`, `TrainingView`; `useUpload` in `DesignUpload`.
5. **Public pages off the sample data:** Navbar menu, shop, category, product, ready item, search and delivery options read the `_lib` readers.
6. **Admin:** dashboard and orders first (daily use), then products, categories and variations, then the four ordered collections, then settings.
7. **Clean up:** remove the device-only stores that are no longer used (`utils/session`, `utils/adminSession`, `utils/adminVariations`, the site content store) and every `utils/sampleData` import in pages. Keep the guest cart, guest favourites and buy-now stores. Add the missing forgot and reset password pages.

After each step: `npx tsc --noEmit`, `yarn build`, then a click-through of the pages that step touched, against the seeded database.
