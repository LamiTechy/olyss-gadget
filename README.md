# Olyss Gadget

A Lagos-based mobile-gadget e-commerce PWA — storefront, account, checkout with
Paystack, warranty tracking, trade-in quotes, instalment requests, reviews &
questions, blog, and a full admin dashboard.

Built with **Next.js (App Router, cacheComponents)**, **TypeScript**, **Tailwind
v4**, **Drizzle ORM**, **Auth.js (NextAuth v5)**, **Cloudflare R2**,
**Brevo** and **Paystack**.

## Features

- **Storefront** — shop with category/facet filters, search, product pages with
  variants, stock levels, reviews & Q&A, compare, wishlist, deals, flash sales,
  bundles, promo codes.
- **Checkout** — cart → address → payment. Paystack (card, bank transfer, USSD)
  when keys are configured, otherwise a local simulated flow; webhook at
  `/api/payments/webhook` (HMAC verified), retry payment from the order page.
- **Account** — order history, order tracking, warranty records, addresses,
  profile.
- **Gadgets for everyone** — trade-in / swap quotes, instalment plan requests,
  device finder, delivery info, FAQ, blog.
- **PWA & notifications** — offline page, web push subscriptions.
- **Admin** (`/admin`, role `admin` only) — dashboard, orders, products,
  categories, inventory, bundles, flash sales, promos, delivery zones,
  customers, trade-in & instalment requests, reviews & Q&A.

## Getting started

```bash
npm install
cp .env.example .env.local   # then edit as needed
npm run dev                  # http://localhost:3000
```

### Database

Migrations live in `drizzle/` and run automatically when the app opens the
database.

- **Local dev (default):** if `DATABASE_URL` is unset or starts with
  `postgres://local`, the app runs **PGlite** (Postgres compiled to WASM) with
  data in `.data/olyss/`. The demo catalogue and an admin user are seeded on
  first run.
- **Production:** set `DATABASE_URL` to a Neon pooled connection string
  (`postgresql://…-pooler…neon.tech/neondb?sslmode=require`).

Manual seed / schema scripts:

```bash
npm run db:generate   # drizzle-kit generate (after editing src/db/schema.ts)
npm run db:seed       # re-seed via scripts/seed.ts
npm run images:fetch  # fetch product images (scripts/fetch-product-images.ts)
```

### Seeded admin login

| Field    | Value                        |
| -------- | ---------------------------- |
| Email    | `admin@olyssgadget.com`      |
| Password | `OlyssDemo123!`              |

Create real admin accounts by setting `role = "admin"` on a user row — every
admin page and server action calls `requireAdmin()`.

### Environment variables

See [`.env.example`](.env.example) for the full annotated list. Highlights:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres (omit / `postgres://local…` for local PGlite) |
| `AUTH_SECRET` | `npx auth secret` |
| `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | live Paystack; omit both for simulated checkout |
| `BREVO_API_KEY` | transactional email + newsletter sync |
| `R2_*` | S3-compatible product image storage |
| `VAPID_*` / `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | web push (`npx web-push generate-vapid-keys`) |
| `NEXT_PUBLIC_SITE_URL` | absolute URLs in emails, invoices, Paystack callbacks |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | development server |
| `npm run build` | production build |
| `npm start` | serve the production build |
| `npm run lint` | ESLint |
| `npm run db:generate` | generate migrations from schema changes |
| `npm run db:seed` | run the seed script |

## Project structure

```
src/
  app/                # routes: shop, product, cart, checkout, account, admin, api…
    admin/            # admin dashboard (server components + server actions)
    api/              # REST-ish route handlers (payments, uploads, push, search…)
  components/         # UI (components/ui), admin UI, storefront sections
  db/                 # Drizzle schema, migrations entry, seed
  lib/                # paystack, orders, email, r2, push, rate-limit, utils…
drizzle/              # SQL migrations
scripts/              # seed & image-fetch scripts
```

## Payments

- Checkout posts to `/api/payments/initialize` → Paystack authorisation URL →
  `/checkout/verify` confirms the return.
- Paystack calls `/api/payments/webhook`; the signature is verified with
  `PAYSTACK_SECRET_KEY` before the order is marked paid.
- Without keys, a simulated payment completes the same order flow so the rest
  of the site can be exercised locally.
- Register the webhook URL in the Paystack dashboard:
  `https://YOUR-DOMAIN/api/payments/webhook`.

## Deploy

Any Node host that runs `next build` / `next start` works (Vercel, Railway,
Render, a VPS). Set the environment variables above, point `NEXT_PUBLIC_SITE_URL`
at the public origin, and run migrations automatically on first boot (handled
by `getDb()`).

Checklist:

1. Neon `DATABASE_URL` (pooled) + `AUTH_SECRET`
2. Paystack keys + webhook URL
3. Brevo, R2 and VAPID keys as needed
4. `NEXT_PUBLIC_SITE_URL` = final domain
