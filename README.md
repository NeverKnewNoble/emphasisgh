# EMFARSIS

Online shop for EMFARSIS, a design, print and branding studio in Accra, Ghana. Customers browse and configure printed products (business cards, flyers, banners, T-shirts, mugs, stickers and promo items), save favourites, and send their cart as an order on WhatsApp. Staff manage orders, products, categories and variations from an admin area.

This repository is the **user interface**. There is no backend yet: products and orders come from sample data, and sign-in, cart, favourites and admin changes are kept in the browser only. Every place that needs a real backend is marked with a `TODO`.

## Getting started

Requires Node.js 20 or later and Yarn 1.

```bash
yarn install
yarn dev
```

Open [http://localhost:3000](http://localhost:3000).

| Command      | What it does                          |
| ------------ | ------------------------------------- |
| `yarn dev`   | Start the development server          |
| `yarn build` | Build for production                  |
| `yarn start` | Run the production build              |

To type-check: `npx tsc --noEmit`. After adding or renaming a route, run `npx next typegen` to refresh the route types (`PageProps`, `LayoutProps`).

## Tech

- [Next.js 16](https://nextjs.org) (App Router, Cache Components, React Compiler)
- React 19 and TypeScript
- Tailwind CSS 4, with the brand colours defined in `src/app/globals.css`
- Fonts: Unbounded for headings, Manrope for text (`next/font`)

## What's in it

### Shop

| Route                         | Page                                                                 |
| ----------------------------- | -------------------------------------------------------------------- |
| `/`                           | Home: shirt-print hero with a "try your logo" preview, card finishes, categories, offers, bestsellers |
| `/shop`                       | All products, grouped by category                                    |
| `/shop/[category]`            | Category page                                                        |
| `/shop/[category]/[item]`     | Product page with options, quantity pricing and add to cart           |
| `/search?q=`                  | Search with category filters and sorting                             |
| `/auth/login`, `/auth/sign-up`| Sign in and create an account                                        |

### Customer account

| Route                 | Page                                   |
| --------------------- | -------------------------------------- |
| `/account/profile`    | Contact and delivery details           |
| `/account/orders`     | Orders with progress and "Buy again"   |
| `/account/cart`       | Cart, sent as an order on WhatsApp     |
| `/account/favourites` | Saved products                         |
| `/account/designs`    | Saved designs                          |

### Admin

Sign in at `/admin/login` (any email and password work for now). The sidebar's **Show sample data** switch turns the sample data off so you can review every page's empty state.

| Route                     | Page                                                             |
| ------------------------- | ---------------------------------------------------------------- |
| `/admin`                  | Dashboard: orders by stage, what needs attention, catalogue summary |
| `/admin/orders`           | Orders with status tabs, search and payment filter               |
| `/admin/orders/[id]`      | Order detail: items, status updates, payment, customer, delivery |
| `/admin/products`         | Products with publish switch, filters and delete                 |
| `/admin/products/new`, `/admin/products/[id]` | Product editor                              |
| `/admin/categories`       | Categories and their sections, order, visibility                 |
| `/admin/variations`       | Reusable options such as sizes, paper and colours                |

## Project structure

```
src/
  app/
    (shop)/            storefront pages, account pages and search
    admin/             admin sign-in and the (panel) pages
    auth/              sign-in and sign-up
  components/
    empty-state/       one file per empty state (admin ones in admin/)
    admin/ account/ home/ product/ search/ cart/ favourites/ ...
  hooks/               browser state: cart, favourites, session, admin
  types/               all TypeScript types
  utils/
    sampleData.ts      all sample content: catalogue, prices, orders, home page copy
    ...                catalogue, pricing, search, formatting and other helpers
public/brand/          logo files and the hero photo
```

Conventions:

- Types live in `src/types`, helpers in `src/utils`.
- Sample content lives only in `src/utils/sampleData.ts`. Server pages import it and pass it to client components as props.
- Each empty state is its own component in `src/components/empty-state/`.

## Before launch

- Connect a database and replace the sample data in `sampleData.ts`.
- Real customer and staff accounts, with admin access checked on the server.
- Save admin changes (orders, products, categories, variations).
- Online checkout and payment (MoMo and card). The cart currently sends the order on WhatsApp.
- Replace the sample prices and offers with real ones.
