# Zeekaboo – online toy shop (version 8)

Zeekaboo's website: the customer storefront, customer accounts, checkout (Cash on Delivery, bank transfer, card and
wallet through PayFast), order tracking, emails, and a separate **admin portal**. It runs as **one Cloudflare Worker**
that deploys from GitHub. Data is in **Neon PostgreSQL** (through Cloudflare Hyperdrive) and uploaded photos are in
**Cloudflare R2**.

**Version 8 (December 2026)** is a brand and experience transformation on top of version 7's platform:

- a **new brand identity** – the "zeekaboo" wordmark whose last two o's are peeking eyes, and **Peeko**, the icon of two
  eyes peeking over an edge (light/dark, horizontal/stacked versions, favicon, app icons, social image) and a
  **colourful, premium design system**: cobalt and coral with sunshine, mint, lavender and tangerine accents on warm
  cream, Bricolage Grotesque + Inter (guide: `docs/BRAND.md`);
- a **rebuilt storefront**: one-row branded header with a **Shop mega menu** (the old scrolling category strip is gone),
  a phone menu drawer, a campaign-style home page whose sections **never repeat a product** (hero, category bento, team
  picks, one editorial campaign, shop by age, real best sellers, brand story, new arrivals, benefits), premium product
  cards with hover photo, badges and **quick view**, product page with a **sticky mobile buy bar**, colourful category
  banners with their types, a **rating filter** (real reviews only), the **gift finder**, **curated collections** and
  optional **gift wrapping** with a card message;
- the **admin portal** restyled as a calm SaaS tool in the brand's colours (dark sidebar, cobalt actions);
- one additive database update: `database/migrations/011_v8_gift_wrap.sql`.

Version 7 (the same month) rebuilt the platform: Next.js + Tailwind storefront, the React admin portal with roles and
audit log, product options, refunds and PayFast hardening (`docs/V7_REPORT.md`).

Report with test results, what still needs real accounts and known limitations: `docs/V8_REPORT.md`.

Contents: [1 How it works](#1-how-it-works) · [2 Folder structure](#2-folder-structure) ·
[3 Run it on your computer](#3-run-it-on-your-computer) · [4 Settings and secrets](#4-settings-and-secrets) ·
[5 Database](#5-database-neon) · [6 Deploy to Cloudflare](#6-deploy-to-cloudflare) ·
[7 Updating through GitHub](#7-updating-through-github) · [8 Tests](#8-tests) ·
[9 Editing the website](#9-editing-the-website) · [10 Product photos](#10-product-photos) ·
[11 Maintenance](#11-maintenance) · [12 More guides](#12-more-guides)

---

## 1. How it works

```
Visitor ─→ Cloudflare Worker (worker/index.js)
             ├─ static files ────────────── .open-next/assets  (public/ + Next.js /_next/static/ files)
             ├─ /api /pay /uploads /media /healthz /sitemap.xml /robots.txt
             │        └─→ Express backend (backend/app.js) ──→ Hyperdrive ──→ Neon PostgreSQL
             │                                              └─→ R2 bucket "zeekaboo-uploads" (photos)
             ├─ old addresses (/p/…, /c/…, /pages/….html, /track, /search…) ─→ 301 redirect to the clean address
             └─ every other page: storefront (/, /shop, /product/…, /checkout…) and admin portal (/admin/…)
                      └─→ Next.js app (src/app, built by OpenNext into .open-next/worker.js)
                              reads data by calling the Express backend inside the same request
PayFast ⇄ /pay/payfast/… (signed notifications; an order is marked paid only after PayFast's signature checks out)
Hourly Cron Trigger → cancel online orders unpaid for 24 h, delete expired sessions
```

- **Next.js app** (`src/`): Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Storefront pages are drawn
  on the server for every visit (current stock and prices; full HTML, titles, canonical addresses, Open Graph and
  structured data). Interactive parts (bag, filters, checkout, account, admin screens) run in the browser.
- **Admin portal** (`src/app/admin`, `src/components/admin`): its server layout checks the admin session before
  drawing anything (not logged in → `/admin/login`). The menu shows only what the admin's role allows, and the
  backend checks the role again on **every** admin API request (`backend/middleware/permissions.js`). Every change is
  written to the audit log.
- **Backend** (`backend/`): Express 4 on Cloudflare's Node.js compatibility. All business rules live here: products,
  options and stock, prices, coupons, delivery fees, orders, refunds, payments, accounts, email codes, emails,
  reviews, the admin API. The browser never talks to the database.
- **Security**: every page gets a fresh Content-Security-Policy *nonce* (only the page's own scripts run). Logins use
  secure, http-only cookies; every change request needs the `X-Requested-With` header and a same-site origin (CSRF
  protection); rate limits protect logins, codes, orders, contact and review forms. Payment keys stay on the server.
- **Bag**: kept on the customer's device (`localStorage` key `zk-cart-v2`). Prices, stock, delivery fee and
  discount are always recalculated by the server.

## 2. Folder structure

```
├── src/                              Next.js app
│   ├── app/
│   │   ├── (shop)/                   storefront pages (layout.tsx = header/footer frame)
│   │   │   ├── page.tsx              home         ├── shop/  category/[slug]/  brand/[slug]/  brands/
│   │   │   ├── product/[slug]/       product      ├── compare/  wishlist/  checkout/  order/[number]/  track-order/
│   │   │   ├── account/ login/ register/ forgot-password/ reset-password/
│   │   │   └── about/ contact/ shipping-delivery/ returns-refunds/ privacy-policy/ terms-and-conditions/ page/[slug]/
│   │   ├── admin/                    admin portal: login/ and (portal)/ – one folder per screen
│   │   ├── globals.css ★             design tokens (colours, fonts, radii, shadows) and base styles
│   │   └── layout.tsx  not-found.tsx  error.tsx  global-error.tsx
│   ├── components/
│   │   ├── ui/                       design-system primitives (buttons, fields, badges, price, notices…), icons, logo
│   │   ├── shop/                     layout/ home/ catalog/ product/ checkout/ order/ account/ content/ lists/
│   │   └── admin/                    AdminProvider, Shell (menu), ui (tables, filters, modal…), charts, views/
│   └── lib/                          store.tsx (bag) · lists.tsx (wishlist, compare, recently viewed) · api.ts ·
│                                     server-api.ts (server → backend) · seo.tsx · site.ts ★ · admin/ (API client, labels)
├── backend/                          Express API: app.js config/ db/ middleware/ routes/ controllers/ services/ utils/ scripts/
├── database/                         setup.sql (all tables) · seed.sql · migrations/ (001…010) · catalog/ (starter catalogue)
├── public/                           static files: fonts/, icons/, assets/ (addresses.js, pay.css, videos), pages/404.html, _headers
├── worker/index.js                   Cloudflare entry: routing, CSP nonce, backend bridge, redirects, cron
├── tools/                            catalog.js (build the catalogue files) · catalog-photos.js (photos named by SKU)
├── tests/                            api/ (backend) · seo/ (search-engine parity) · e2e/ (browser) · support/ (mocks)
├── docs/                             guides (section 12)
├── tools/brand/                      brand file generator (wordmark outlines, icon, PNG sizes)
├── wrangler.jsonc                    Cloudflare Worker settings (bindings, build command, non-secret vars)
├── next.config.ts  open-next.config.ts  postcss.config.mjs  tsconfig.json
├── server.js                         Express backend on Node.js (local development)
└── .env.example  .dev.vars.example   settings templates (copy, never commit the copies)
```

★ = the files you are most likely to edit (section 9).

## 3. Run it on your computer

Needs **Node.js 20.9+ (22 recommended)** and **PostgreSQL 13+**. Full walkthrough: `docs/LOCAL_DEVELOPMENT.md`.

```bash
npm install
```

Create the local database once (in `psql` as `postgres`):

```sql
CREATE ROLE zeekaboo LOGIN PASSWORD 'zeekaboo';
CREATE DATABASE zeekaboo OWNER zeekaboo ENCODING 'UTF8';
```

```bash
cp .env.example .env
cp .dev.vars.example .dev.vars
npm run migrate
npm run seed
npm run create-admin -- you@example.com "a-long-password" "Your Name"
```

Then choose:

| Command | What runs | Address | Use it for |
|---|---|---|---|
| `npm run dev` | the real Cloudflare runtime (workerd): Worker + backend + built Next.js app | http://localhost:8787 | checking everything as it will run live (builds on start, ~1 min) |
| `npm run dev:node` **and** `npm run dev:web` (two terminals) | Express on :3000 + Next.js dev server on :3001 (instant reload) | http://localhost:3001 | working on pages, styles and admin screens |

The admin portal is at `/admin` (log in with the account from `create-admin`). Use PayFast **sandbox** keys only
(or none) on your computer – never live keys.

## 4. Settings and secrets

**Secrets** (never in GitHub): Cloudflare → Workers & Pages → your Worker → Settings → Variables and Secrets → Add →
type **Secret**. Locally: `.dev.vars` (for `npm run dev`) or `.env` (for the Node.js tools).

| Name | Needed | What |
|---|---|---|
| `SESSION_SECRET` | **yes** | 32+ random characters; protects logins |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | first launch | owner account, created on the first visit if no admin exists. Delete `ADMIN_PASSWORD` afterwards |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ORDER_NOTIFY_EMAIL` | for emails | order emails, sign-up / login codes, password reset (`docs/NOTIFICATIONS.md`) |
| `PAYFAST_MERCHANT_ID`, `PAYFAST_SECURED_KEY` | for online payment | from PayFast: sandbox keys for testing, live keys only on the live site (`docs/PAYMENT_GATEWAYS.md`) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_*` | optional | WhatsApp order messages |

**Not secret** – in `wrangler.jsonc` → `vars`: `BASE_URL`, `NODE_ENV`, `STORAGE_DRIVER=r2`, `TRUST_PROXY`,
`UPLOAD_MAX_MB`, `SMTP_PORT`, `SMTP_SECURE`, `PAYFAST_MODE` (`sandbox` / `live`), `PAYFAST_MERCHANT_NAME`.

**Cloudflare resources** (bindings in `wrangler.jsonc`): `HYPERDRIVE` (Neon), `UPLOADS` (R2 bucket
`zeekaboo-uploads`), `IMAGES` (Cloudflare Images, resizes uploads), `ASSETS` (static files). The Worker is called
`zeekaboo-final` in `wrangler.jsonc` – change `name` if your existing Worker has another name.

Without SMTP the shop still works (no emails, accounts without email codes). Without the PayFast secrets the online
payment option is shown as unavailable and cannot be chosen; Cash on Delivery keeps working.

## 5. Database (Neon)

**Version 8 needs `database/migrations/011_v8_gift_wrap.sql`**, and before it `009_catalog_v6.sql` and
`010_v7_commerce.sql` if the live database does not have them yet. The live site in December 2026 ran version 5, so it
needs **all three, in order: 009, 010, 011**. They only **add** tables and columns (010: product options, refunds,
audit log, payment attempts, the "manager" role; 011: gift wrapping on orders) and change no existing rows. Make a Neon branch (backup) first, then run them once: Neon → SQL Editor → paste the file
→ Run (or `DATABASE_URL=… npm run migrate`, which applies only files not applied yet). Until they are run the shop
keeps working; options, refunds and the audit log stay unavailable.

**Starter catalogue** (optional, 216 toys): `database/catalog/catalog.sql` in the SQL Editor (or
`DATABASE_URL=… npm run catalog:import`). Safe to run again; existing products are never changed. Read
`database/catalog/README.md` first (prices, stock and photos must be checked).

New database: run all of `database/setup.sql` (includes 009, 010 and 011), then `database/seed.sql`. Give Hyperdrive
Neon's **direct** connection string (pooling **off**, `?sslmode=require`). Details: `docs/POSTGRESQL.md`.

Never run `DROP`, `TRUNCATE` or `DELETE` on the live database without a backup (Neon → Branches).

## 6. Deploy to Cloudflare

The Worker deploys from GitHub (**Workers Builds**): Cloudflare → Workers & Pages → your Worker → Settings → Build:

| Setting | Value |
|---|---|
| Git repository / branch | your repository, `main` |
| Build command | *(empty)* |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Build variable | `NODE_VERSION` = `22` |

`npx wrangler deploy` runs the build in `wrangler.jsonc` (`npx opennextjs-cloudflare build`: storefront and admin
portal into `.open-next/`), then uploads the Worker and the static files.

From your computer instead (after `npx wrangler login`):

```bash
npm run build     # checks + full build + bundle into dist/ without uploading
npm run deploy    # checks + build + upload
```

**Order for going live with version 8:** 1) back up (Neon branch), 2) run migrations 009, 010 and 011, 3) deploy,
4) open `/healthz`, the home page, a product, `/admin`. Step by step with checks and rollback: `docs/LIVE_DEPLOYMENT.md`.

**Rollback:** Workers & Pages → your Worker → Deployments → previous version → **Rollback**. Older versions work with
a database that has 009, 010 and 011 (they ignore the new tables and columns).

## 7. Updating through GitHub

Every commit to `main` deploys the site. Work on a branch and merge when ready (Workers Builds can build preview
versions of other branches). Never upload `node_modules/`, `.next/`, `.open-next/`, `.wrangler/`, `dist/`, `.env`
or `.dev.vars` (`.gitignore` excludes them). The GitHub website accepts at most 100 files per upload – use GitHub
Desktop or git for a whole new version.

## 8. Tests

The tests run against a **local** server only (they refuse any other address), with local stand-ins for the email
server and PayFast (`tests/support/mocks.mjs`). No real payment is ever made. Setup: `tests/README.md`.

```bash
npm run test:mocks     # terminal 1: stand-in email server (2525) and PayFast (4010)
npm run dev            # terminal 2: the site on 127.0.0.1:8787 with the test .dev.vars from tests/README.md
npm test               # backend API: store, accounts, admin, roles, refunds, payments, limits, catalogue
npm run test:seo       # search-engine parity with the site before the redesign
npm run test:e2e       # browser journeys (shop, admin) at phone / tablet / laptop widths; fails on console or CSP errors
npm run typecheck      # TypeScript
npm run check          # syntax, required files, settings
```

Latest results: `docs/V7_REPORT.md`.

## 9. Editing the website

| What | Where |
|---|---|
| Products, options, prices, stock, photos, categories, brands, coupons, banners, page texts, announcements, delivery fees, payment options, contact details | **Admin portal** (`/admin`) – no code needed |
| Who may do what in the admin portal | Admin → Admin users (roles); the role rules are in `backend/middleware/permissions.js` |
| Colours, fonts, corner rounding, shadows | `src/app/globals.css` (`@theme` tokens) – brand rules in `docs/BRAND.md` |
| Logo and icons | `public/brand/`, `public/icons/`, React: `src/components/ui/Logo.tsx` (generated by `tools/brand/`) |
| Category / age colours | `src/lib/brand.ts` |
| Curated collections | `src/lib/collections.json` (title, line, filters – also used for search-engine titles) |
| Gift wrapping (on/off, price) | Admin → Store settings → Gift wrapping (off until you offer it) |
| Buttons, fields, badges and other building blocks | `src/components/ui/primitives.tsx` |
| Home page section order, main menu, footer links, newsletter texts | `src/lib/site.ts` |
| A storefront page | `src/app/(shop)/<address>/page.tsx` and its components in `src/components/shop/` |
| An admin screen | `src/app/admin/(portal)/<screen>/page.tsx` and `src/components/admin/views/` |
| A new information page | Admin → Pages → Add page; it appears at `/page/<link-name>` |
| Page addresses / old-address redirects | `public/assets/js/addresses.js` (shared by Worker and backend) |
| Search-engine titles and descriptions | `backend/services/seo.js` (store-wide: Admin → Settings → SEO) |
| Security headers | `worker/index.js` (pages) and `public/_headers` (static files) – keep them in step |

After editing: `npm run typecheck`, try it with `npm run dev:web` (or `npm run dev`), commit.

## 10. Product photos

The catalogue has **no real product photos yet**. Toys without a photo show a quiet tone-on-tone drawing of their kind
of toy with the label **"Photo coming soon"** – never a photo of a different toy. Licensed photo sources were checked
(Wikimedia Commons, Openverse, open datasets); none gave usable, correctly licensed photos of these exact products
(details in `docs/V7_REPORT.md`). Add your own photos:

- one toy: Admin → Products → the product → Photos (upload, reorder, choose the main photo, alt text, replace, delete);
- many at once: Admin → Products → Import → "Photos by SKU" (files named `ZKC-BT-01.jpg`, `ZKC-BT-01-2.jpg`…), or
  `npm run catalog:photos`; `database/catalog/photos-needed.csv` lists every SKU still without a photo.

Uploads are resized into 480 px and 1200 px WebP versions; pages pick the right size for the screen.

## 11. Maintenance

- **Health**: `/healthz` answers `{"ok":true,"database":"ok"}`; logs in Workers & Pages → your Worker → Observability.
- **Audit log**: Admin → Audit log shows every admin change and every failed admin login.
- **Backups**: Neon point-in-time history; create a Neon branch before manual database work. Orders CSV: Admin → Orders.
- **Updating packages**: `npm outdated`, update on a branch, run all tests (section 8) before merging.
- **Secrets**: rotate `SESSION_SECRET` if it may have leaked; remove `ADMIN_PASSWORD` after the first login; to reset
  an admin password set `ADMIN_RESET=true` with a new `ADMIN_PASSWORD`, open the site once, then delete both.
- **Hourly job**: Cron Trigger `17 * * * *` (cancels unpaid online orders after 24 h, removes expired sessions).

## 12. More guides

| Guide | |
|---|---|
| `docs/V8_REPORT.md` | version 8: brand and experience transformation, test results, photos, what needs real accounts |
| `docs/BRAND.md` | logo, icon, colours, type, shapes – how to use the brand |
| `docs/V7_REPORT.md` | version 7: platform rebuild, admin portal, PayFast status |
| `docs/CLOUDFLARE_DEPLOYMENT.md` | first setup: Neon, Hyperdrive, R2, GitHub, secrets, domain, PayFast |
| `docs/LIVE_DEPLOYMENT.md` | moving the live zeekaboo.com safely, with checks and rollback |
| `docs/LOCAL_DEVELOPMENT.md` | running everything on your computer |
| `docs/ADMIN_GUIDE.md`, `docs/OPERATIONS_GUIDE.md` | using the admin portal, daily operations |
| `docs/PAYMENT_GATEWAYS.md` | PayFast: setup, safety rules, what to confirm with PayFast before going live |
| `docs/NOTIFICATIONS.md`, `docs/POSTGRESQL.md` | email / WhatsApp, database |
| `docs/archive/` | reports and plans from earlier versions |
