# TehnoTrade

[![CI](https://github.com/spasojewagner/e-commerce-tehnotrade/actions/workflows/ci.yml/badge.svg)](https://github.com/spasojewagner/e-commerce-tehnotrade/actions/workflows/ci.yml)

An online store for consumer electronics, built for a client in Serbia. The interface is in Serbian. The catalog of 3,218 products comes from the client's WooCommerce shop.

**[Open the demo](https://tehnotrade-demo.vercel.app)**: the real catalog without the server. Your cart and orders stay in your browser, and one click turns you into an admin.

![The home page: a room in one shade of orange where every appliance leads to its category](docs/home.jpg)

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query and Zustand in the store. Express 5, MongoDB with Mongoose, and JWT in an httpOnly cookie on the server. Pictures are my own 3D models, built and rendered in Blender with Python.

## What it does

- **The room.** Every appliance on the home page leads to its category. Point at one and the rest of the room turns the colour of the wall.
- **Search.** Suggestions while typing, Serbian letters optional ("frizider" finds "Frižider"), and the thing itself before its accessories.
- **Catalog.** Filters by brand, price and stock, sorting and pages. All of it lives in the address, so any list can be shared or bookmarked.
- **Budget finder.** Pick a kind of product and an amount, and see what fits it, most expensive first.
- **Cart and checkout.** The cart needs no account and follows you to other devices after signing in. Delivery is 500 dinars, free from 50,000, paid on delivery.
- **Orders.** Shoppers see their own orders and can withdraw one while it is pending.
- **Admin.** Sales by day, best sellers, all orders with status changes, and customers.

## How the hard parts work

- **Stock.** Each line is taken with a conditional update, so two shoppers can never both buy the last unit. If one line is short, nothing is taken. Cancelled and withdrawn orders put the goods back, once.
- **Money.** Prices, delivery and totals are calculated on the server from the database. What the browser sends is ignored.
- **Access.** Sign-up always creates a regular account. Admin routes check the role on the server, and someone else's order answers 404, so order ids can't be probed.
- **The catalog import.** The WooCommerce export had lost č, ć and đ, mixed separators and left 180 products without a category. [`scripts/catalog.ts`](e-commerce-backend/scripts/catalog.ts) repairs all of that, and skips obvious mistakes such as an OLED television for 26 dinars. It prints what it skipped, so someone can correct it in the shop.
- **One store, two sources.** Pages talk to one [interface](e-commerce-frontend/src/api/types.ts). The Express server implements it, and so does the [demo](e-commerce-frontend/src/api/demo.ts), with the same rules for stock, delivery and orders.

## Running it

The demo needs only Node.js 20 or newer:

```bash
cd e-commerce-frontend
npm install
npm run dev:demo                  # http://localhost:5173
```

The full version also needs MongoDB, local or Atlas:

```bash
# API, http://localhost:4000
cd e-commerce-backend
cp .env.example .env
npm install
npm run import:products           # loads the catalog, safe to repeat
npm run dev

# Store, http://localhost:5173
cd ../e-commerce-frontend
npm install
npm run dev
```

To make an account an admin, sign up in the store and run `npm run make-admin -- you@example.com` in `e-commerce-backend`.

## Tests

```bash
cd e-commerce-backend && npm test     # 24 tests: roles, orders, stock, delivery, cart, search, the import
cd e-commerce-frontend && npm test    # 7 tests: the demo follows the same rules, names, pictures
```

The API tests start a temporary MongoDB. Set `MONGO_TEST_URI` to use your own. GitHub Actions runs both, with type checks, lint and both builds, on every push.

## Good to know

- Card payment is described in the client's legal texts but is not built. Orders are paid on delivery.
- The client's old site, where the product photos lived, is offline. Until there are new ones, a product shows the 3D picture of its kind and says so.

## Where things are

```
e-commerce-backend/
  app.ts                 the Express app, used by the server and the tests
  controllers/ models/ routes/ midleware/ config/
  scripts/               catalog import, demo export, make-admin
e-commerce-frontend/
  src/api/               the interface and its two sources
  src/pages/             store and admin pages
  src/info/              the client's legal texts
  scene/                 the 3D models and the scripts that render them
```
