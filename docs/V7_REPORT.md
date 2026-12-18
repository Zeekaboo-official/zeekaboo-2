# Zeekaboo version 7 – rebuild report (18 December 2026)

Branch `rebuild/v7`, built from version 6 (commit `6212d7c`). **Not deployed**: the live site (zeekaboo.com, version 5)
was not touched, no production data or credentials were used, and no real payment was made.

## 1. What was rebuilt

| Brief | Done |
|---|---|
| **Stack** | Next.js 16 (App Router, Server Components for every storefront page) + React 19 + TypeScript + **Tailwind CSS 4**; Express backend, Neon via Hyperdrive, R2 and one Cloudflare Worker kept; OpenNext build verified (`wrangler deploy --dry-run`: 7.9 MB, **1.59 MB gzipped**) |
| **Design system** | New, quiet palette (warm white, ink, one berry accent, sage/honey/sky for states), Fraunces + Inter self-hosted (OFL), tokens in `src/app/globals.css`, primitives in `src/components/ui/primitives.tsx`. The old colourful CSS, cartoon logo, Nunito/Quicksand fonts and the old admin CSS were removed. The PayFast hand-over page, the backend 404 page and the email layout use the same brand |
| **Storefront** | announcement bar; header (search with suggestions, account, wishlist, bag); main menu Shop all · Categories (mega menu) · New arrivals · Best sellers · Brands · Offers · Gift ideas; horizontal category bar (touch, trackpad, mouse wheel, arrows only when there is more, current category marked); short home page (hero, categories, best sellers, one promotion, shop by age, new arrivals, trust row, newsletter, footer) |
| **Shop** | listing with filters (category, type, brand, age, price, availability), sorting, numbered pages; search results; category and brand pages; **brands index** (`/brands`) |
| **Product page** | gallery with thumbnails, hover zoom, full-screen viewer (prev/next, swipe, keyboard); brand, rating, price and saving, availability, SKU, ages, description, highlights, specifications; **options** (e.g. colour) with their own stock; quantity, add to bag, buy now, wishlist, compare; delivery details; tabs with reviews and a review form; shipping and returns; related, bought together (from real orders), recently viewed |
| **Shopping flows** | wishlist (device or account), bag drawer, checkout (COD, bank transfer, PayFast), order page with status timeline, order tracking, accounts (sign-up with email code, log in by password or code, password reset, addresses, order history, profile), coupons, contact form, newsletter, **compare** (up to 4) |
| **Admin portal** | new React portal at `/admin` (section 3) replacing the old HTML admin |
| **Backend** | product options with stock per option (orders, cancellations, refunds, inventory all option-aware), refunds, roles checked on the server for every admin API route, audit log, payments admin, bulk product actions, category ordering and type management, dashboard figures for 30 days, brands index and compare SEO entries |
| **PayFast** | section 4 |
| **SEO** | server-rendered pages, titles/descriptions/canonical/robots/Open Graph/JSON-LD from `backend/services/seo.js`, sitemap (now with `/brands`), robots.txt (adds `/compare`, `/admin`), new PNG logo for structured data |
| **Database** | `database/migrations/010_v7_commerce.sql` – additive only; checked to run twice without error |

## 2. Test results (local server, local database, stand-in email and PayFast)

Run on 18 December 2026 against `wrangler dev` (the real Workers runtime) on 127.0.0.1:8787.

| Suite | Result |
|---|---|
| `npm test` – backend API (store, accounts, admin, payments, limits, catalogue, version 7) | **54 passed, 0 failed**, 1 skipped by default (importer check needs `TEST_DATABASE_URL`) – run separately with it: **passed** |
| `npm run test:seo` – search-engine parity with the site before the redesign | **37 / 37 passed** (one intended difference recorded: the default description no longer says "colourful") |
| `npm run test:e2e` – browser journeys at 390 / 820 / 1366 px | **18 / 18 passed**, no console or CSP errors |
| `npm run typecheck` | passed |
| `npm run check` | passed (warnings only for settings that are empty locally: BASE_URL, SMTP, PayFast) |
| `npx wrangler deploy --dry-run` | passed |

Also checked by hand with screenshots at 390, 820, 1366 and 1920 px: home, shop, product, checkout, brands, compare and
every admin screen. Problems found this way and fixed: the category bar started a little scrolled; placeholder
drawings were oversized; the empty-bag checkout had no page heading; the product form scrolled sideways on phones; two
product-form fields had the same label ("Option name"), now "Option type" and "Option name".

**What the tests do not prove:** that your real SMTP account, your real PayFast merchant account, Cloudflare Images and
the live Hyperdrive/R2 bindings work. Check those once after deploying (section 6).

## 3. Admin portal

Screens: Dashboard · Orders (filters, CSV, detail, status and payment updates, bank-transfer proofs, PayFast log,
refunds) · Payments (records and gateway messages, secrets removed) · Customers (detail, block/unblock) · Discount
codes · Products (filters, bulk actions, form with options, SEO, photos: upload, order, main photo, alt text, replace,
delete) · Product import (CSV and photos by SKU) · Inventory (adjust per option, history) · Categories (order,
show/hide, image, types) · Brands · Reviews · Banners · Pages · Messages · Subscribers · Store settings · Admin users ·
Audit log · My account.

Security: the server layout checks the session before drawing any admin page; the menu follows the role; every admin
API route requires a permission (`backend/middleware/permissions.js`); every change and every failed login is written
to the audit log (field names only, never values); http-only session cookies, CSRF header + origin check, login rate
limit. Tested: a staff account does not see owner sections, gets "No access" on them, and the API answers 403.

## 4. PayFast

The integration is complete and tested **against a local stand-in gateway only**. There were no PayFast credentials,
so the real PayFast sandbox has **not** been tested, and no real or test payment was made with PayFast.

- Server-side initiation (access token), auto-posted hand-over form, return and server notification (IPN) handling.
- An order becomes paid only when `validation_hash` checks out on the server (constant-time compare), the amount
  matches, the currency is PKR, the order was placed with PayFast, and the transaction ID is not already used by
  another order. The browser's return alone never marks an order paid ("confirming your payment" + re-check).
- Idempotent: repeated notifications record one payment; retries use a new basket (`<order>-R2`…); every message is
  logged (`payment_logs`) and visible in Admin → Payments with secrets removed.
- Secrets only in server environment; `.env.example` has separate sandbox and production instructions.
- **To confirm with PayFast before going live:** the table in `docs/PAYMENT_GATEWAYS.md` (endpoints, field names, hash
  formula, success codes, notification method, basket reuse, a status-inquiry API). PayFast Pakistan publishes no
  public API reference; the sources used are listed there (none official).

## 5. Product photos – decision

The catalogue (216 starter toys + the shop's 16) has **no real product photos**. Toys without a photo show a quiet
tone-on-tone drawing of their kind of toy, labelled "Photo coming soon" – never a photo of a different toy.

Why: these are generic starter products, not specific branded items with licensed press photos. Sources checked in
version 6 and again now: Wikimedia Commons (API rate-limited, answers 429 "too busy"), Openverse (anonymous quota used
up), the Unsplash dataset (its licence does not allow publishing the images in a shop), Open Images (the usable photos
show branded or second-hand toys). Using any of them would have meant showing a toy that is not the product, or
copyrighted brand imagery, which the brief rules out.

Ready for real photos: Admin → product → Photos; Admin → Products → Import → photos by SKU; `npm run catalog:photos`;
`database/catalog/photos-needed.csv` lists all SKUs without a photo. Uploads become 480 px and 1200 px WebP files.

## 6. Still to check with your real accounts (after deploying)

1. Migrations 009 and 010 on Neon (Neon branch first), then deploy (README section 6, `docs/LIVE_DEPLOYMENT.md` Part 8).
2. `/healthz`, a product page, `/admin` login, Admin → Audit log shows the login.
3. Upload one product photo (R2 + Cloudflare Images resizing).
4. SMTP: place a COD order and check the order email.
5. PayFast **sandbox** keys + `PAYFAST_MODE=sandbox`: one paid and one cancelled test payment; check Admin → Payments.
   Only then live keys and `PAYFAST_MODE=live`.
6. The Worker name in `wrangler.jsonc` is `zeekaboo-final`; change `name` if your live Worker is called differently.

## 7. Known limitations

- Orders have no separate tracking-number field: the courier and tracking number go in the order note, which the
  customer sees.
- The admin product list cannot be sorted (the API has no sort for it); photos are reordered with earlier/later
  buttons, not drag and drop; options have no photo of their own.
- No PayFast status-inquiry call (no documented endpoint): an order whose notification never arrives stays awaiting
  payment and is cancelled after 24 h.
- "Recommendations" are related products (same category/type) and "bought together" from real orders – no
  personalised engine. Notifications are the existing email (and optional WhatsApp) messages.
- JazzCash / Easypaisa direct gateways are not built (customers can use them through PayFast).
- `compatibility_date` in `wrangler.jsonc` is 2025-10-01 (works; can be moved forward after testing).
