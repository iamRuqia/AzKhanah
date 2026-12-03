# از خانه · AZ KHANA

**From home, to the customer's hands.** A platform for home-based businesses in Afghanistan (launching in Kabul):
a business-management app for sellers, a personal online shop for each seller, and a marketplace for customers.

Dari-first · full RTL · prices in AFN · cash on delivery · mobile-first · light on data.

---

## Quick start (local, no installs besides Node)

Requires **Node.js 20.12+** (tested on 24). No PostgreSQL or Docker needed in development: the app uses an
embedded Postgres (PGlite) automatically when `DATABASE_URL` is empty.

```bash
npm install
npm run db:reset      # creates the local database + categories + admin + demo shops/products/orders
npm run dev           # http://localhost:3000
```

Demo accounts created by `db:reset` (local only):

| Role   | Phone        | Password           |
| ------ | ------------ | ------------------ |
| Seller | `0700000001` | `Demo-1234`        |
| Seller | `0700000002` | `Demo-1234`        |
| Seller | `0700000003` | `Demo-1234`        |
| Admin  | `0700000000` | `ChangeMe-Admin-123` (from `ADMIN_PASSWORD`) |

Want an empty database with only categories + admin? `npm run db:setup` instead of `db:reset`.

### Useful commands

| Command                | What it does |
| ---------------------- | ------------ |
| `npm run dev`          | Applies pending migrations, then starts Next.js |
| `npm run build` / `start` | Production build / server |
| `npm run typecheck`    | TypeScript check |
| `npm test`             | 47 automated tests (isolated temporary database, PGlite) |
| `npm run test:pg`      | Same 47 tests through the real `postgres` driver — requires an **empty** `TEST_DATABASE_URL` (see below) |
| `npm run db:generate`  | Generate a new SQL migration after editing `src/db/schema.ts` |
| `npm run db:migrate`   | Apply migrations to the configured database |
| `npm run db:seed`      | Categories + admin (idempotent). `db:seed:demo` adds demo data |
| `npm run db:reset`     | **Local only** — wipes `./.data` and re-creates demo data (refuses to run if `DATABASE_URL` is set) |

> If the embedded dev database ever gets corrupted (e.g. the dev server was force-killed mid-write), run `npm run db:reset`.
> The embedded engine is single-process and for development only — production uses real PostgreSQL.

---

## What's built

**Public**
- Dari landing page (hero, categories, featured shops/products, how it works, seller benefits, footer)
- Marketplace `/products`: search, category chips, price range, sort (latest / popular / price), pagination
- Shops directory `/shops`; per-seller storefront `/shop/<slug>` with search, WhatsApp contact, share buttons, Open Graph tags
- Product page: gallery, stock state, quantity, "buy" / add to cart, seller card, related products, share (incl. native share **with the image** where supported), report listing
- **Offline support (PWA):** a service worker caches static assets and images (repeat visits cost almost no data) and shows a friendly Dari offline page when the connection drops. It never caches pages, API responses, the dashboard or admin. Active in production builds only. The cart lives in `localStorage` and is re-validated against the server, checkout without an account, order tracking by secret code `/track`, `/order/<code>`

**Seller dashboard** `/dashboard`
- Today's sales, total/pending orders, products, estimated revenue and profit, 7-day chart, recent orders, quick actions, share box
- Products: create/edit/delete, up to 6 photos (auto-compressed in the browser), stock, availability toggle, optional cost price, search & filters
- Orders: tabs by status, detail page with the full workflow (accept/reject → processing → completed / cancel), WhatsApp + call buttons to the customer
- **Live new-order alerts:** the dashboard checks for new orders every 30 s (only while the tab is visible, a ~30-byte request), shows a toast, updates the badges and puts `(۳)` in the browser tab title
- Customers: spending, order count, last order, history
- Accounting: expenses by category, daily and monthly reports (**monthly = Solar Hijri months**: حمل، ثور، جوزا… with Afghan names), **revenue and profit clearly separated** (profit = revenue − cost of goods − expenses)
- Settings: shop info, logo/cover, delivery areas & fee, accept-orders switch, payment note, password change

**Legal pages:** `/terms` and `/privacy` (Dari), linked from the footer and the signup form. They are drafts that describe what the app actually does; **have a local lawyer review them** and keep them in sync if you change providers or features.

**Admin** `/admin`: platform stats, recent activity, users (suspend/activate, **reset a seller's password** — generates a one-time temporary password, shown once, and signs them out everywhere; there is no SMS/email recovery yet), shops (suspend/activate), categories (add/edit/enable), reported listings (hide product / resolve / dismiss)

**Mobile API** `/api/v1/*` — see [API](#api-for-the-flutter-app).

### Key decisions
- **Customers order as guests** (name + phone + address). No account friction; the order is tracked with an unguessable code. Customer accounts are a later step.
- **No online payment.** Cash on delivery or seller-arranged payment.
- **Stock is reserved when an order is placed** (atomic `UPDATE … WHERE stock >= qty`), and returned if the order is rejected/cancelled.
- **Prices always come from the database**, never from the client.
- **Privacy:** only city + optional area are stored/shown — never the home address. Customer phone numbers are visible only to the seller they ordered from.
- **Dates** are shown in the Afghan Solar Hijri calendar with Persian digits; day boundaries use `Asia/Kabul`.
- **Cities** are configured in `src/config/cities.ts` (Kabul enabled). Enabling another city is one flag.
- **Languages:** all UI text is in `src/i18n/fa.ts`. To add Pashto/English, create `ps.ts` / `en.ts` with the same shape and select it in `src/i18n/index.ts`.

---

## Tech stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · Drizzle ORM · PostgreSQL
(PGlite in dev) · Zod 4 · Vazirmatn font (self-hosted) · lucide icons. Only 11 runtime dependencies.

```
src/
  app/              routes: (public) landing/market/shop/product/cart/order, (auth), onboarding, dashboard, admin, api
  actions/          server actions (auth, shop, products, orders, accounting, admin, reports, cart, track)
  components/       UI primitives, forms, cart, uploader, share, dashboard/admin navigation
  data/             read queries: catalog.ts (public), seller.ts (scoped to a shop), admin.ts
  db/               schema.ts (tables, enums, constraints, indexes) + lazy connection
  lib/              auth, validation (Zod, Dari messages), orders-service, storage, rate-limit, format, dates…
  i18n/             fa.ts dictionary
  config/           cities
drizzle/            generated SQL migrations
scripts/            migrate, seed, reset, tests
```

### Database
Tables: `users`, `sessions`, `seller_profiles`, `shops`, `shop_settings`, `categories`, `products`, `product_images`,
`customers`, `orders`, `order_items`, `expenses`, `reviews` (modelled, UI later), `reports`.
Money is stored as whole AFN integers. CHECK constraints guard prices, stock, quantities and ratings; order items
snapshot title/price/cost so history survives product edits and deletion.

---

## Security model

- **Auth:** phone + password; passwords hashed with scrypt (per-user salt). Sessions are random 256-bit tokens; only their SHA-256 is stored. Cookie is `HttpOnly`, `SameSite=Lax`, `Secure` in production. Suspending a user deletes their sessions.
- **Authorization is enforced on the server**, on every request: `requireSeller()` / `requireAdmin()` in layouts, pages **and** actions. Every seller query takes the shop id from the signed-in user — never from the URL or form — so a seller cannot read or change another seller's products, orders, customers or finances (covered by tests).
- **Validation:** all input goes through Zod on the server (Dari messages). Text is normalized (Arabic/Persian letters, control characters stripped). Search terms are escaped for `ILIKE`. SQL is parameterized by Drizzle.
- **Uploads:** authenticated + rate-limited; type detected from magic bytes (not filename/MIME); only JPEG/PNG/WebP, ≤5 MB; SVG/HTML rejected; served with `nosniff` and a locked-down CSP. Only URLs we generated can be stored in the database.
- **Rate limiting:** login, registration, checkout, order lookup, uploads, reports, password change. Counts are stored in Postgres, so every server instance shares them.
- **Headers:** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`. React escapes all output.
- No secret is exposed to the browser. Only `NEXT_PUBLIC_*` variables are public.

---

## Environment variables

See [`.env.example`](./.env.example). Summary:

| Variable | Needed in production | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | yes | Absolute URL for share links, OG tags, sitemap |
| `DATABASE_URL` | **yes** | PostgreSQL connection string (empty ⇒ embedded dev DB) |
| `PG_POOL_MAX` | recommended on Vercel | Pool size (1–3 on serverless) |
| `STORAGE_DRIVER` | yes | `local` or `s3` |
| `LOCAL_STORAGE_PATH` (`UPLOAD_DIR` alias) | when `local` | Absolute folder for uploads on cPanel/VPS (default: `./.data/uploads`). Served at `/uploads/…` by the app — not via `public_html` |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL`, `S3_REGION` | when `s3` | R2 / S3 / MinIO bucket |
| `ALLOWED_COUNTRY_CODES` | for release | Calling codes allowed to sign up / log in, e.g. `93`. **Empty = any country (default).** Not applied to order checkout |
| `DEFAULT_COUNTRY` | no | ISO country assumed for numbers typed without `+`/`00`, pre-selected in the picker (default `AF`) |
| `TRUSTED_PROXY_HOPS` | if behind more than one proxy | Proxies in front of the app (default 1); used for rate limiting |
| `ADMIN_PHONE`, `ADMIN_PASSWORD` | at seed time | First admin account |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP`, `NEXT_PUBLIC_SUPPORT_EMAIL` | optional | Footer contact links |

---

## Deployment

### Neon (verified)
The app, migrations, seed and the **full test suite** have been run against real PostgreSQL 17 on Neon (Frankfurt, `aws-eu-central-1`):
all 33 tests pass over a direct connection, and order placement, rollbacks and the last-item race were verified through
Neon's **pooled** connection with `PG_POOL_MAX=3`. Notes:
- Use the **pooled** URL (`…-pooler…`) for the running app and the **direct** URL for migrations/seed. Put the direct URL in `DATABASE_URL_UNPOOLED`; `db:migrate` / `db:seed` prefer it automatically.
- Neon's URLs include `channel_binding=require`; the driver accepts them unchanged.
- Setting `DATABASE_URL` in `.env.local` makes `npm run dev` migrate and use *that* database. Keep production credentials out of `.env.local`; use a separate Neon branch for development.
- `db:seed:demo` refuses to run when `DATABASE_URL` is set (override: `ALLOW_DEMO_SEED=1`, staging only). `db:reset` always refuses.
- `db:seed` refuses to run when `DATABASE_URL` is set and `ADMIN_PASSWORD` is missing, shorter than 12 characters, or still `ChangeMe-Admin-123`. That default is only for the embedded dev database.
- With `NODE_ENV=production`, the app throws on startup if `DATABASE_URL` is empty. It does not fall back to the embedded database.
- The CLI (`npx neonctl …`) can create/claim projects and print connection strings, so none of this needs the web console.

### Option A — Vercel + managed Postgres + R2 (recommended to start)
1. **Postgres:** create a database (Neon, Supabase, or Vercel Postgres). Copy the connection string (use the *pooled* one on serverless).
2. **Images:** create a Cloudflare R2 (or S3) bucket, make it publicly readable (or put a public domain in front), and create an access key. Set `STORAGE_DRIVER=s3` and the `S3_*` variables. *(Vercel's filesystem is read-only, so `local` storage will not work there.)*
3. **Vercel:** import the repo, set all variables above (`DATABASE_URL`, `PG_POOL_MAX=2`, `NEXT_PUBLIC_SITE_URL`, …).
4. **Migrate + seed once** from your machine against the production DB:
   ```bash
   DATABASE_URL="postgres://…" npm run db:migrate
   DATABASE_URL="postgres://…" ADMIN_PHONE=07XXXXXXXX ADMIN_PASSWORD='a-strong-password' npm run db:seed
   ```
   (Do **not** run `db:seed:demo` or `db:reset` in production.) Run `npm run db:migrate` again on every deploy that includes new migrations.
5. Deploy, open `/login` with the admin account, and review categories in `/admin/categories`.

### Option B — one server with local disk (VPS or cPanel with Node.js)

Install Node 20+, set `DATABASE_URL` (Neon is fine), then:

```env
STORAGE_DRIVER=local
LOCAL_STORAGE_PATH=/home/YOUR_CPANEL_USER/az-khana-storage/uploads
```

Images are **not** dropped in `public_html`. The app stores files on disk and serves them at `GET /uploads/<uuid>.webp` with correct MIME headers and security headers.

**cPanel (e.g. tick.company) — manual steps**

1. **Setup Node.js App** (or equivalent): application root = where you cloned the repo (e.g. `/home/user/az-khana`), Node 20+, start `npm start` (production build).
2. **Create folder** (File Manager): `/home/user/az-khana-storage/uploads` — sibling to `public_html`, **not** inside `public_html`.
3. **Permissions:** `755` on `az-khana-storage` and `uploads`; owner = the Linux user that runs Node (often your cPanel user).
4. **Proxy:** point the site (subdomain or main domain) at the Node port; all traffic including `/uploads/…` must hit the Next.js app.
5. **Back up** `az-khana-storage/uploads` regularly (cPanel Backup or rsync).

To use R2 later, set `STORAGE_DRIVER=s3` and the `S3_*` variables; local files and R2 code paths both stay in the repo.

```bash
npm ci && npm run db:migrate && npm run db:seed && npm run build
npm start            # put Caddy/Nginx in front for HTTPS; run with pm2/systemd
```

> **Rate limiting is stored in Postgres** (`rate_limits`). Every instance shares the same counts, including short-lived serverless instances that use the same `DATABASE_URL`.

### Stale pending orders (stock release)

An unanswered order is cancelled after `PENDING_ORDER_TTL_HOURS` (default **48**, minimum **6**) and its reserved stock goes back on the shelf. The same state machine as a seller cancel is used. The sweep also runs at checkout and when a seller opens the web dashboard or `GET /api/v1/seller/dashboard` and `GET /api/v1/seller/orders` (once a minute **per shop**).

A scheduler is **not** turned on in this repo (no `vercel.json`, no installed crontab). When you choose a host, use one of these:

- **HTTP:** `GET` or `POST /api/cron/release-stale` with `Authorization: Bearer $CRON_SECRET`. If `CRON_SECRET` is unset the route returns 503. On Vercel Hobby, cron runs at most daily; a 15-minute interval needs a plan that allows it, or an external pinger. Add the schedule in the host's dashboard — do not commit it until that decision is made.
- **VPS / cPanel:** `npm run orders:release-stale` (or `npx tsx scripts/release-stale-orders.ts`) from the app directory, with `DATABASE_URL` set. Example, not installed by the app: `*/15 * * * * cd /home/USER/az-khana && /usr/bin/npx tsx scripts/release-stale-orders.ts >> logs/cron.log 2>&1`

---

## API for the Flutter app

Base path `/api/v1`. JSON envelope: `{ "ok": true, "data": … }` or `{ "ok": false, "error": "…", "fieldErrors": {…} }`.
Errors are in Dari. The same business rules (validation, stock, pricing) as the web app apply — the web app and the
API share one code path (`src/lib/orders-service.ts`, `src/lib/product-edit.ts`, `src/data/*`).

| Method & path | Auth | Description |
| --- | --- | --- |
| `GET /health` | – | Liveness |
| `GET /categories` | – | Active categories with product counts |
| `GET /products?q&category&sort&min&max&city&page&pageSize` | – | Marketplace list. `sort`: `latest`, `popular`, `price_asc`, `price_desc` |
| `GET /products/:id` | – | Product detail with images, shop, delivery info |
| `GET /shops?q` · `GET /shops/:slug` | – | Shops; a shop with its products |
| `POST /orders` | – | `{ name, phone, city, address, note?, items:[{productId, quantity}] }` → one order per shop |
| `GET /orders/:code` | – | Order status by tracking code. Customer fields only: no cost price and no internal ids. Shop name, slug, WhatsApp and phone are included. |
| `POST /auth/login` | – | `{ phone, password }` → `{ token, expiresAt, user }` |
| `GET /me` | Bearer | Current user and shop |

Authenticated calls use `Authorization: Bearer <token>`; POST bodies must be `application/json`.

**Seller endpoints** (seller token; every query is scoped to the caller's own shop, never to an id from the request):

| Method & path | Description |
| --- | --- |
| `GET /seller/dashboard` | Today's sales, orders, pending, revenue, estimated profit, 7-day series |
| `GET /seller/orders?status=` · `GET /seller/orders/:id` | Orders (with per-status counts) and order detail |
| `POST /seller/orders/:id/status` | `{ status, reason? }` — enforces the workflow, restocks on reject/cancel |
| `GET /seller/products?q&availability` · `GET /seller/products/:id` | Own products |
| `POST /seller/products` | Create. `{ title, price, stock, images[], description?, costPrice?, categoryId?, available? }` |
| `PATCH /seller/products/:id` | Partial edit. Omitted fields stay as they are (`available` is not turned off). Send `stockBasis` (the stock last read) when changing stock; if you omit it, the current stock is used. Send `images` only when replacing the list. |
| `POST /seller/products/:id/availability` | `{ available: boolean }` |
| `GET /seller/customers?q` · `GET /seller/customers/:id` | Customers with spending and history |
| `GET /seller/finance?from&to` | Income, cost of goods, expenses, profit for a date range (≤ 366 days) |

Image upload for the app: `POST /api/upload` (multipart `file`, bearer token). The server strips EXIF, XMP, IPTC, and GPS before saving (camera orientation is kept; no extra image library). Send the returned URL in `images` when creating or editing a product. `stockBasis` on edit is the stock from `GET /seller/products/:id`; send the same number back to leave stock unchanged.

---

## Tests and verification

`npm test` runs 47 tests against a throwaway database: input normalization (Persian digits, phone formats),
upload sniffing, login timing (unknown phone still runs the password check), simultaneous signups for one phone, order creation and pricing, stock reservation, rollback on partial failure, the last-item race,
product edits that must not erase reserved stock, the order state machine, restocking, **seller data isolation**, profit arithmetic, search escaping, moderation visibility, product views that ignore crawlers, image URLs limited to files this app stored, creating and editing a product on the seller's own shop, rate limits stored in the database.

### Launch check: real PostgreSQL (`test:pg`)

1. In Neon (or your host), create a **new empty branch** — not the branch you use for `npm run dev`.
2. Copy its connection string into `.env.local` as `TEST_DATABASE_URL=` (use the **direct/unpooled** URL if Neon gives you two).
3. Run `npm run test:pg` — preflight must print `Scratch database is empty`, then all 47 tests should pass.
4. Delete the branch when finished, or keep it only for CI. If tests fail because tables already exist, run `TEST_ALLOW_WIPE=1 npm run test:pg:wipe` (only on `TEST_DATABASE_URL`, never on dev).

What has been verified, and what has not:

- ✔ Type-check, production build, and all 33 tests pass.
- ✔ Seller API exercised over HTTP, including cross-seller reads and writes being refused (404), admin/anonymous access (403/401), workflow enforcement and content-type checks.
- ✔ Service worker verified in a real browser against a production build: installed, controlled the page, cached assets, and showed the offline page with the server killed.
- ✔ Solar Hijri conversion checked against the browser's ICU calendar for every day 2000–2060.
- ✔ Manually exercised in a browser: login, product creation (Persian digits), cart, checkout, full order workflow, dashboard numbers recomputed correctly.
- ✔ Production server run over HTTP: security headers, bearer auth, upload validation (SVG disguised as PNG rejected), tampered prices ignored, rate limiting (429), unauthenticated access redirected.
- ✔ No horizontal overflow on 17 key pages at 390px width.
- ✔ The production `postgres` driver connects and applies the full migration over the real wire protocol.
- ✔ **Full suite (47 tests) run on a real PostgreSQL server** via `npm run test:pg` and `TEST_DATABASE_URL` (scratch Neon project; preflight refuses DBs that already have `users`). If the scratch DB was used before: `TEST_ALLOW_WIPE=1 npm run test:pg:wipe`, then `npm run test:pg`.
- ✘ **S3/R2 uploads are implemented but untested** against a real bucket (no credentials were available).
- ✘ No automated browser/E2E suite, no load testing, and no testing on real low-end Android devices or Afghan mobile networks.
- ✔ Unknown shop/product/order URLs return HTTP 404 in a production build (there is no public `loading.tsx` that would stream a 200 skeleton first).
