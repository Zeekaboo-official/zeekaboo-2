# Automated tests

These tests check the shop the way a customer and the admin use it, through the real API, on a **local** copy of the
site and a **local test database**. They create orders, customers, coupons and settings, so the test client refuses to
run against any address other than this computer (`127.0.0.1` / `localhost`).

| File | What it checks |
|---|---|
| `tests/api/store.test.mjs` | health check, start-up data, home, product list (filters, sort, search, paging), product page, information pages, cart prices and coupons, cash-on-delivery and bank-transfer orders (stock, duplicate submit, private order link, transfer proof), tracking, newsletter, contact and review forms, CSRF protection |
| `tests/api/account.test.mjs` | sign-up with the emailed 6-digit code, log in / out, log in with an emailed code, profile, password change, saved addresses, order history, forgotten-password email link |
| `tests/api/admin.test.mjs` | admin log in, categories, products, stock changes, orders (status, cancel returns stock once, CSV), reviews (hidden until published), coupons, pages, lists, owner-only areas, staff accounts, partial settings save |
| `tests/api/payments.test.mjs` | PayFast: token request and redirect form, signed success (IPN), wrong signature, wrong amount, wrong currency, a signed message for a non-PayFast order, the same transaction ID used for two orders, a retry with a new basket (`-R2`), customer return (success / failure / unsigned = pending), gateway down |
| `tests/api/limits.test.mjs` | the per-visitor limits on admin log-in and the contact form |
| `tests/api/catalog.test.mjs` | version 6: brands (admin + shop), types and filter counts, search suggestions, product details, product reviews (hidden until published, star ratings), "bought together" from real orders, wish lists, the delete safeguard, and (with `TEST_DATABASE_URL`) that the starter-catalogue import adds nothing the second time |
| `tests/api/v7.test.mjs` | version 7: product options (create, choose, stock per option, removal), per-option stock adjustments, bulk actions, refunds (limits, restock, full refund), admin roles enforced by the server (manager, staff), the audit log, payments list, subcategory rename, category order, dashboard figures |
| `tests/api/v8.test.mjs` | version 8: no product repeated across home-page sections, gift wrapping (off by default, priced by the server, stored on the order, visible in admin), the rating filter counts only published reviews, collections and gift-finder search-engine tags, sitemap |
| `tests/seo/parity.test.mjs` | what search engines see (status codes, old-address redirects, titles, descriptions, canonical, robots, Open Graph, structured data) compared with `tests/baseline/seo-baseline.json`, which was recorded from the site **before** the storefront redesign |
| `tests/e2e/storefront.e2e.mjs` | a real browser (Playwright + Chromium) at phone (390 px), tablet (820 px) and laptop (1366 px) widths. **Shop:** every page opens with its heading and without sideways scrolling; filters, sorting and numbered pages; the category bar; bag → cash-on-delivery checkout; bank transfer; PayFast hand-over (stopped before the gateway); product gallery and buy now; sign-up with the emailed code and addresses; contact form; search suggestions; wishlist; compare; product tabs / review form / recently viewed; the mega menu. **Version 8:** no category strip, Shop mega menu, phone menu drawer, category banner types, quick view, gift finder (prices within the budget), collections, gift wrapping at checkout. **Admin portal:** the server-side login gate and every screen at laptop and phone widths; a brand and a product with two options made in the forms (and the shop asking for a choice); bulk hide; delete; a staff account limited by role (menu and server); an order confirmed, marked paid and partly refunded. Any browser console error, blocked script (CSP) or failed file fails the test. Screenshots go to `tests/e2e/screens/` |

Email and PayFast are **stand-ins** (`tests/support/mocks.mjs`): a small mail server that keeps the messages, and a fake
PayFast that hands out test tokens. They prove that the shop sends the right email and the right PayFast form and
handles PayFast's signed answers correctly. They do **not** prove that your real SMTP account or your real PayFast
merchant account work: check those by hand once after deploying (`docs/V7_REPORT.md`, "Still to check with your real accounts").

## Running the tests

1. A local PostgreSQL database with the tables and sample data (`docs/LOCAL_DEVELOPMENT.md`).
2. A file `.dev.vars` in the project folder (never uploaded to GitHub) with test settings:

   ```
   SESSION_SECRET=any-long-random-text-for-local-tests
   ADMIN_EMAIL=audit-test@example.com
   ADMIN_PASSWORD=audit-test-password-123
   BASE_URL=http://127.0.0.1:8787
   NODE_ENV=development
   SMTP_HOST=127.0.0.1
   SMTP_PORT=2525
   SMTP_SECURE=false
   MAIL_FROM=Zeekaboo Test <shop@example.com>
   PAYFAST_MERCHANT_ID=TEST-MERCHANT
   PAYFAST_SECURED_KEY=test-secured-key
   PAYFAST_BASE_URL=http://127.0.0.1:4010
   ```

   `PAYFAST_BASE_URL` sends PayFast requests to the stand-in. Never set it on the live site.

3. In one terminal start the stand-ins, in a second the site, then run the tests in a third:

   ```bash
   npm run test:mocks
   ```

   ```bash
   npm run dev
   ```

   ```bash
   npm test
   ```

   ```bash
   npm run test:seo
   ```

   ```bash
   npm run test:e2e
   ```

   The browser tests need Playwright and Chromium. If they are not on your computer:
   `npm i -D playwright` and `npx playwright install chromium` (don't commit the `package.json` change if you only
   need it locally).

The admin account in `.dev.vars` is created automatically the first time the site starts with an empty admin table.
Use `TEST_BASE_URL`, `TEST_ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD` to point the tests elsewhere on this computer.

Each test client acts as a separate visitor (it sends its own `CF-Connecting-IP`, which only the local development
server accepts; on Cloudflare this header is always set by Cloudflare itself), so the per-visitor rate limits do not
interfere between tests. Running the whole suite many times in a row within an hour can still hit the limits; restart
`npm run dev` to reset them.

## Updating the SEO baseline

Only after an intended change (for example a new page title format):

```bash
node tests/seo/capture.mjs tests/baseline/seo-baseline.json
```
