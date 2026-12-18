# Zeekaboo brand guide (version 8)

## The idea
**Peekaboo is how play begins.** The first game every child learns – hiding, peeking, the giggle when someone pops
back – is the heart of the brand. It appears in two marks:

- **The wordmark** – "zeekaboo" in heavy, friendly letters whose last two o's are a pair of **peeking eyes**.
- **Peeko, the icon** – two eyes peeking over an edge, in a rounded square. It is the favicon, the app icon, the
  admin portal mark and a small mascot on banners.

Both are original drawings: the letters are outlined from Bricolage Grotesque (SIL Open Font License) and then
modified; the eyes and the icon are drawn for Zeekaboo. No other brand's assets are used.

## Files (`public/brand/`, `public/icons/`)

| File | Use |
|---|---|
| `wordmark.svg` | **primary logo** on light backgrounds (cobalt letters, midnight pupils) – header, emails, documents |
| `wordmark-on-dark.svg` | dark backgrounds (cream letters, sunshine eyes) – footer, admin sidebar |
| `wordmark-midnight.svg` | one-colour midnight version (print, stamps) |
| `wordmark-white.svg` | on photos or cobalt panels |
| `logo-horizontal.svg`, `logo-horizontal-on-dark.svg` | icon + wordmark side by side – marketing, invoices |
| `logo-stacked.svg`, `logo-stacked-on-dark.svg` | icon above wordmark – social profiles, packaging, square spaces |
| `icon.svg`, `icon-on-dark.svg`, `icon-coral.svg` | the compact icon (Peeko) |
| `public/icons/favicon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | browser and home-screen icons |
| `public/icons/logo.png` | logo for search engines (structured data) |
| `public/icons/og-default.png` | default image when a page is shared on social media (1200 × 630) |

In code, use `<Logo tone="brand | dark | ink | white" />` and `<BrandIcon />` (`src/components/ui/Logo.tsx`) – they draw
the same shapes inline, so they are sharp at every size and need no extra download.

Rules: keep clear space around the wordmark of at least the height of one "o"; never stretch, outline, rotate the
wordmark or change the eye colours outside the variants above; on busy photos use `wordmark-white.svg` on a dark overlay.

Regenerating the files (only if the lettering or colours change): `python3 tools/brand/wordmark.py <BricolageGrotesque
variable .ttf from github.com/google/fonts>`, then `python3 tools/brand/build.py` and `node tools/brand/png.cjs`.

## Colour
Colourful but considered: warm cream pages, deep midnight text, cobalt as the brand colour and coral as its partner;
sunshine, mint, lavender and tangerine as accents for categories, ages and campaign panels – never all at once.

| Token | Hex | Use |
|---|---|---|
| `cobalt` | #2443D6 | primary: buttons, links, brand panels (white text 6.6:1) |
| `cobalt-deep` / `cobalt-soft` / `cobalt-50` | #1A31A3 / #E4E9FF / #F2F4FF | hover, tinted panels |
| `coral` | #FF6A55 | second brand colour: badges, newsletter, offers (midnight text on it) |
| `coral-ink` | #C8382A | coral for text – sale prices (4.9:1 on white) |
| `sun` | #FFC93C | stars, highlights, accents on dark |
| `mint` / `mint-ink` | #3CC9A0 / #12795C | in stock, success |
| `lavender`, `tangerine` | #A79BF2, #FF9A2E | category and campaign accents |
| `ink` (midnight) | #141A3A | text (15.9:1 on cream), footer, admin sidebar |
| `canvas` (cream) | #FFF8EF | page background |
| `surface` | #FFFFFF | cards, panels |

Each category always gets the same tint (`src/lib/brand.ts → tintFor`), and each age group has its own colour.

## Type
- **Bricolage Grotesque** (display, 700–800, slightly condensed) – headings, prices, numbers. Expressive and friendly.
- **Inter** – everything else: body text, forms, the admin portal (where Inter is also used for headings).
Both are self-hosted (`public/fonts/`, licences included).

## Shape and motion
Rounded, soft shapes: cards 22 px, photos 18 px, fields 14 px, buttons fully round. Blobs and circles in brand colours
sit behind photos. Shadows are soft and tinted midnight. Motion is short and purposeful (cards lift on hover, the
logo's eyes glance sideways now and then, a gentle float on hero photos) and switched off for visitors who ask for
reduced motion.

## Admin portal
Same brand, calmer: midnight sidebar with the dark wordmark and Peeko, cobalt for the active section and main actions,
cool grey background, Inter headings and smaller radii (the `.admin-ui` scope in `src/app/globals.css`).
