# Zeekaboo version 8 – brand and experience transformation (18 December 2026)

Branch `rebuild/v8`, built on version 7 (kept as branch `backup/v7-final` and as `BACKUP-Zeekaboo-Website-v7.zip`).
**Not deployed**: the live site was not touched, no production data or credentials were used, no real payment was made.

## 1. What changed

| Brief | Done |
|---|---|
| **New brand identity** | Custom wordmark "zeekaboo" whose last two o's are **peeking eyes** (outlined from Bricolage Grotesque, OFL, then modified) and **Peeko**, an icon of two eyes peeking over an edge. Primary, horizontal, stacked and icon versions for light and dark backgrounds, favicon (SVG + PNG), app icons, logo for search engines, social-sharing image, admin branding. Guide: `docs/BRAND.md`. Old cartoon logo, Nunito/Quicksand/Fraunces fonts and old colours removed |
| **Colour system** | Cobalt (primary) + coral (second) with sunshine, mint, lavender and tangerine accents on warm cream, midnight text; each category and age group has its own consistent tint (`src/lib/brand.ts`). Contrast checked for text uses (cobalt 6.6:1 with white, coral-ink 4.9:1, midnight 15.9:1) |
| **Visual direction** | Bricolage Grotesque display type, rounded shapes, colour blobs behind photos, tinted product stages, soft navy shadows, card lift and photo zoom on hover, a quick glance animation in the logo's eyes, reduced motion respected |
| **Header & navigation** | The scrolling category strip is **removed**. Branded header (logo, wide smart search, account, wishlist, cobalt Bag button), main menu (Shop · New in · Best sellers · Gift finder · Collections · Brands · Offers – entries hide when they would be empty), a **Shop mega menu** (every category with photo/drawing and top types, shop by age, brands, collections, a gift-finder tile), a phone **menu drawer** |
| **Homepage** | Rebuilt as one story: campaign hero → category bento → team picks → one editorial campaign (real offer figures, or the gift finder when there are no offers) → shop by age → best sellers (only from real orders) → brand story → new arrivals → shopping benefits; newsletter in the footer. **No product appears twice** – the backend hands out unique sets (tested). No demo reviews and no invented statistics |
| **Product cards** | Tinted photo stage, second photo on hover, offer / new / low-stock badges, wishlist heart, **quick view**, brand or type, name, age, rating only from real reviews, price with real previous price, round add-to-bag (or "choose option") |
| **Product page** | Two-column layout, gallery on a tinted stage (thumbnails, zoom, full-screen viewer, swipe), brand, rating, price and saving, availability, ages, highlights, options, quantity, add to bag, buy now, wishlist, compare, delivery; tabs (description, specifications, reviews, shipping & returns), bought together, related, recently viewed; **sticky add-to-bag bar on phones** |
| **Category & collection pages** | Colour banner with product count, category photo and its types as chips; filters for category, type, brand, age, price, availability, **customer rating** (only shown when real reviews exist), sorting, numbered pages. **Collections** (`/collections`) – eight curated, live filtered lists |
| **Discovery & shopping** | **Gift finder** (age + budget + interests → toys in stock), collections, quick view, compare, wishlist sync, recently viewed, bought together, delivery estimates, **gift wrapping with a card message** (off until the owner offers it; priced by the server, stored on the order, shown in admin and emails) |
| **Admin portal** | Same features as version 7, restyled as a calm SaaS tool: midnight sidebar with the dark wordmark and Peeko, cobalt actions, cool grey canvas, Inter headings. Gift-wrapping setting and order display added |
| **Backend** | Unique home-page product sets, category cover photos, `hasOffers`, rating filter (published reviews only) with facet count, gift wrapping in quote/order/email, collection and gift-finder SEO entries and sitemap. Migration `011_v8_gift_wrap.sql` (additive) |

## 2. Reference site

`https://zeekaboo-preview.vercel.app/` was reviewed (after you allowed the host) for layout direction only. Kept:
the main-menu-plus-dropdown navigation idea, a campaign hero with CTA pair, gift finder entry points, best sellers
and new arrivals, a store/brand story. Deliberately **not** followed: its "Demo review" testimonials (presented as
reviews), its "in numbers" statistics, and repeated product rows – the brief rules these out.

## 3. Product photos

**This delivery has no real product photos yet.** Products show the brand's tone-on-tone drawing of their kind of toy
on a coloured stage (the product page says "Photo coming soon") – never a photo of a different toy and never an AI
image presented as the product.

What was tried, honestly:
- **Wikimedia Commons** (freely licensed photos) is the only licensed source this build environment can reach. You
  approved identifying the downloader with the shop's website only. Licence data loads fine, but image downloads from
  this shared network address are refused after short bursts ("robot policy", HTTP 429) for 10–20 minutes at a time.
  A slow, polite sourcing run (one product type at a time, every candidate checked by eye, licence and author recorded)
  was continuing in the background when this ZIP was made; finished photos will follow as an update.
- **Openverse** requires a registered account with an email address – not used, because you chose not to share one.
- Stock libraries such as Unsplash, Pexels or Google Images are not reachable from this environment, or their terms
  do not allow using their photos as product photos of different products.

Ready for real photos: Admin → product → Photos (upload, order, main photo, alt text, replace, delete); Admin →
Products → Import → photos by SKU; or `npm run catalog:photos -- <folder> --credits credits.csv` then
`npm run catalog:build`. `database/catalog/photos-needed.csv` lists every SKU. Uploads are stored in R2 and resized
into 480 px and 1200 px WebP. **Best for the brand: your own photos of your actual stock** – one consistent studio
setup (soft light, cream or white background) makes the new design look its best.

## 4. Tests (local server, local database, stand-in email and PayFast)

Run on 18 December 2026 against `wrangler dev` (the real Workers runtime) on 127.0.0.1:8787.

| Suite | Result |
|---|---|
| `npm test` – backend API (store, accounts, admin, payments, limits, catalogue, v7, **v8**) | **58 passed, 0 failed**, 1 skipped by default (importer check, run separately with `TEST_DATABASE_URL`: **passed**) |
| `npm run test:seo` – search-engine parity | **37 / 37 passed** |
| `npm run test:e2e` – 20 browser journeys at 390 / 820 / 1366 px (shop and admin) | **20 / 20 passed**, no console or CSP errors |
| `npm run typecheck`, `npm run check` | passed |
| `npx wrangler deploy --dry-run` | passed – 7.9 MB, **1.62 MB gzipped** |
| Fresh install from `database/setup.sql` + `seed.sql` + `catalog.sql` | passed – 232 products, 12 categories, migrations 001–011 |

New in v8 and covered by tests: no category strip; Shop mega menu and phone drawer; category banner types; quick view;
gift finder (results within the chosen budget); collections; gift wrapping at checkout (server price, order page,
admin); no product repeated across home sections; rating filter ignores unpublished reviews; collections and gift
finder SEO and sitemap. Also checked by hand with screenshots at 390, 820, 1366/1440 and 1920 px.

## 5. Still needs your accounts or access

1. Database: run 009, 010 and 011 on Neon (after a Neon branch backup), then deploy (`docs/LIVE_DEPLOYMENT.md`, Part 9).
2. SMTP: check one order email (it now includes gift wrapping when chosen).
3. PayFast: sandbox keys first – see "Confirm with PayFast before going live" in `docs/PAYMENT_GATEWAYS.md`.
   The integration is unchanged from version 7 and still tested only against the local stand-in.
4. R2 + Cloudflare Images: upload one product photo in the admin portal after deploying.
5. Gift wrapping: switch on in Admin → Store settings only if you offer it.

## 6. Known limitations

- Orders have no separate tracking-number field (use the order note).
- The admin product list cannot be sorted; photos are reordered with buttons rather than drag and drop.
- Recommendations are related products (same category/type) and "bought together" from real orders, not a
  personalised engine. "Seasonal collections" are edited in `src/lib/collections.json` (no admin screen yet).
- No PayFast status-inquiry call (no documented endpoint).
