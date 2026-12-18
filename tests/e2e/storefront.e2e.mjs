// Browser tests of the storefront and the admin portal (version 7) (Playwright + Chromium) against a LOCAL test server.
//   npm run test:e2e        (needs the same setup as npm test: wrangler dev on 127.0.0.1:8787 + npm run test:mocks)
// Checks real customer journeys at phone, tablet and laptop widths, and fails on any browser console error –
// including Content-Security-Policy violations. Screenshots go to tests/e2e/screens/ (not committed).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { BASE, ADMIN, waitForMail, uid } from '../support/client.mjs';

// Playwright: the project's own copy (npm i -D playwright) or one installed on the machine (found through NODE_PATH)
const { chromium } = createRequire(import.meta.url)('playwright');
const SHOTS = new URL('./screens/', import.meta.url).pathname;
const WIDTHS = { phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1180 }, laptop: { width: 1366, height: 900 } };
let browser;
const errors = [];

before(async () => { await mkdir(SHOTS, { recursive: true }); browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function page(size = 'laptop') {
  const ctx = await browser.newContext({ viewport: WIDTHS[size], extraHTTPHeaders: { 'CF-Connecting-IP': `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250) + 1}` } });
  const p = await ctx.newPage();
  // Console errors fail the test. "Failed to load resource" is left to the response check below, because a page that
  // is meant to answer 404, or the admin's "am I logged in?" check (401), also prints it.
  p.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(`${p.url()} → ${m.text()}`); });
  p.on('response', (r) => { const u = new URL(r.url()); if (r.status() >= 400 && u.origin === new URL(BASE).origin && r.request().resourceType() !== 'document' && !u.pathname.startsWith('/api/')) errors.push(`${u.pathname} answered ${r.status()}`); });
  p.on('pageerror', (e) => errors.push(`${p.url()} → ${e.message}`));
  return p;
}
const noErrors = (what) => { const e = errors.splice(0); assert.deepEqual(e, [], `${what}: browser console errors`); };

test('every page loads at phone, tablet and laptop widths without console or CSP errors', async () => {
  const paths = ['/', '/shop', '/shop?age=0-2', '/shop?page=2', '/category/baby-toddler', '/category/baby-toddler?sub=bath-toys', '/product/bath-duck-trio', '/product/rainbow-stacking-rings',
    '/brands', '/compare', '/gift-finder', '/collections', '/collections/stem-starters', '/wishlist', '/about', '/contact', '/track-order', '/login', '/register', '/checkout', '/admin/login', '/no-such-page'];
  for (const [size] of Object.entries(WIDTHS)) {
    const p = await page(size);
    for (const path of paths) {
      const r = await p.goto(BASE + path, { waitUntil: 'networkidle' });
      assert.equal(r.status(), path === '/no-such-page' ? 404 : 200, path);
      assert.ok(await p.locator('h1').first().isVisible(), `${path} (${size}) shows its heading`);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `${path} (${size}) has no sideways scrolling (${overflow}px)`);
      if (['/', '/shop', '/product/bath-duck-trio', '/checkout', '/brands'].includes(path)) await p.screenshot({ path: `${SHOTS}${size}${path.replace(/[/?=]+/g, '_') || '_home'}.png`, fullPage: path !== '/' });
    }
    await p.context().close();
  }
  noErrors('page tour');
});

const count = async (p) => Number(((await p.getByRole('status').filter({ hasText: /toy/ }).first().textContent()) || '').replace(/,/g, '').match(/\d+/)?.[0] || 0);

test('shop: filters update the address and the list, sorting, numbered pages, filter panel on phones', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  const all = await count(p);
  assert.ok(all > 24, `the shop lists the catalogue (${all})`);
  await p.getByLabel('Baby (0–2 yrs)').check();
  await p.waitForURL(/age=0-2/);
  await p.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
  const baby = await count(p);
  assert.ok(baby > 0 && baby < all, `age filter narrows the list (${baby} of ${all})`);
  assert.ok(await p.getByRole('button', { name: /Remove filter: Baby/ }).isVisible(), 'active filter chip shown');
  await p.getByRole('combobox', { name: 'Sort', exact: true }).selectOption('low');
  await p.waitForURL(/sort=low/);
  await p.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  const firstName = await p.locator('main article h3').first().textContent();
  await p.getByRole('navigation', { name: 'Pages' }).getByRole('link', { name: '2', exact: true }).click();
  await p.waitForURL(/page=2/);
  assert.notEqual(await p.locator('main article h3').first().textContent(), firstName, 'page 2 shows other toys');
  // phone: the filters open as a panel and close with Escape
  const m = await page('phone');
  await m.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  await m.getByRole('button', { name: /^Filters/ }).click();
  await m.getByRole('dialog', { name: 'Filters' }).waitFor();
  await m.keyboard.press('Escape');
  await m.getByRole('dialog', { name: 'Filters' }).waitFor({ state: 'detached' });
  await p.context().close(); await m.context().close();
  noErrors('shop filters');
});

test('navigation: no category strip under the header; the Shop mega menu and the phone drawer list every category', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  assert.equal(await p.getByRole('navigation', { name: 'Categories' }).count(), 0, 'no horizontal category strip');
  await p.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Shop' }).hover();
  const panel = p.locator('#mega-menu');
  await panel.waitFor();
  assert.ok(await panel.getByRole('link', { name: /Soft Toys/ }).first().isVisible());
  assert.ok(await panel.getByRole('link', { name: /Find the perfect gift/ }).isVisible(), 'gift finder tile');
  await p.keyboard.press('Escape');
  const m = await page('phone');
  await m.goto(BASE + '/', { waitUntil: 'networkidle' });
  await m.getByRole('button', { name: 'Open menu' }).click();
  const drawer = m.getByRole('dialog', { name: 'Menu' });
  await drawer.waitFor();
  await drawer.getByRole('link', { name: /^Soft Toys/ }).click();
  await m.waitForURL(/\/category\/soft-toys$/);
  await p.context().close(); await m.context().close();
  noErrors('navigation');
});

async function addFirstToyToCart(p) {
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /^Add .+ to bag$/ }).first().click();
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('zk-cart-v2') || '{"items":{}}').items && Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2')).items).length > 0);
}
async function fillCheckout(p, email) {
  await p.locator('#c-first_name').fill('Test');
  await p.locator('#c-last_name').fill('Buyer');
  await p.locator('#c-email').fill(email);
  await p.locator('#c-phone').fill('03001234567');
  await p.locator('#c-area').fill('Gulshan');
  await p.locator('#c-street').fill('Street 1, near the park');
  await p.waitForSelector('#order-total');
}

test('bag → checkout with cash on delivery → order page, bag emptied', async () => {
  const p = await page('phone');
  await addFirstToyToCart(p);
  await p.getByRole('button', { name: /^Bag/ }).click();
  const drawer = p.getByRole('dialog', { name: /bag/i });
  await drawer.waitFor();
  await drawer.getByRole('link', { name: /Checkout/ }).click();
  await p.waitForURL(/\/checkout$/);
  await p.waitForSelector('#order-total');
  await p.getByLabel('Cash on delivery').check();
  await p.getByRole('button', { name: 'Place order' }).click();
  assert.ok(await p.getByText('Please enter your first name').first().isVisible(), 'missing fields are explained');
  await fillCheckout(p, `e2e-${uid()}@example.com`);
  // gift wrapping (when the shop offers it): the server adds its price to the total
  const wrap = p.getByLabel(/Gift wrap this order/);
  const wrapped = (await wrap.count()) > 0;
  if (wrapped) {
    const before = await p.locator('#order-total').textContent();
    await wrap.check();
    await p.locator('#c-giftmsg').fill('Happy birthday!');
    await p.waitForFunction((b) => document.querySelector('#order-total').textContent !== b, before);
  }
  await p.getByRole('button', { name: 'Place order' }).click();
  await p.waitForURL(/\/order\/.+\?t=/);
  assert.ok(await p.getByRole('heading', { name: /Thank you, Test!/ }).isVisible(), 'thank-you message');
  if (wrapped) assert.ok(await p.getByText(/Card: “Happy birthday!”/).isVisible(), 'gift wrapping on the order page');
  await p.waitForFunction(() => !location.search.includes('new=1'), null, { timeout: 5000 });
  const items = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2') || '{"items":{}}').items).length);
  assert.equal(items, 0, 'bag emptied');
  await p.screenshot({ path: SHOTS + 'phone_order.png', fullPage: true });
  await p.context().close();
  noErrors('cash on delivery checkout');
});

test('bank transfer: order page shows the accounts and accepts the transaction ID', async () => {
  const p = await page('laptop');
  await addFirstToyToCart(p);
  await p.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await fillCheckout(p, `e2e-${uid()}@example.com`);
  const bank = p.getByLabel('Bank transfer');
  if (!(await bank.isEnabled())) { await p.context().close(); return; } // bank transfer not set up on this server
  await bank.check();
  await p.getByRole('button', { name: 'Place order' }).click();
  await p.waitForURL(/\/order\//);
  await p.getByLabel('Transaction ID').fill('E2E-' + uid());
  await p.getByRole('button', { name: 'Send payment details' }).click();
  await p.getByText('We received your payment details').waitFor();
  await p.context().close();
  noErrors('bank transfer');
});

test('online payment: bag is kept and the customer is sent to the PayFast hand-over page', async () => {
  const p = await page('laptop');
  await addFirstToyToCart(p);
  await p.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await fillCheckout(p, `e2e-${uid()}@example.com`);
  const online = p.getByLabel('Card or wallet');
  if (!(await online.isEnabled())) { await p.context().close(); return; }
  await online.check();
  await p.route(/127\.0\.0\.1:4010|apps\.net\.pk/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>gateway</h1>' }));
  await Promise.all([p.waitForURL(/\/pay\/payfast\/|gateway|4010/), p.getByRole('button', { name: /Continue to pay/ }).click()]);
  const pending = await p.evaluate(() => localStorage.getItem('zk-pending'));
  assert.ok(pending && JSON.parse(pending).number, 'order remembered until PayFast confirms');
  const items = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2')).items).length);
  assert.ok(items > 0, 'bag kept until the payment is confirmed');
  await p.context().close();
  errors.splice(0); // the gateway page itself is outside the shop
});

test('product page: gallery viewer, quantity, Buy now goes to checkout', async () => {
  const p = await page('tablet');
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  await p.locator('main article h3 a').first().click();
  await p.waitForURL(/\/product\//);
  await p.getByRole('button', { name: 'One more' }).click();
  assert.match(await p.getByRole('group', { name: 'Quantity' }).textContent(), /2/);
  const viewer = p.getByRole('button', { name: /Open full-screen photos/ });
  if (await viewer.count()) {
    await viewer.click();
    await p.getByRole('dialog', { name: 'Photo viewer' }).waitFor();
    await p.keyboard.press('Escape');
    await p.getByRole('dialog', { name: 'Photo viewer' }).waitFor({ state: 'detached' });
  }
  await p.getByRole('button', { name: 'Buy now' }).click();
  await p.waitForURL(/\/checkout$/);
  await p.waitForSelector('#order-total');
  await p.context().close();
  noErrors('product page');
});

test('account: sign up with the emailed code, add an address, log out', async () => {
  const p = await page('phone');
  const email = `e2e-${uid()}@example.com`;
  await p.goto(BASE + '/register', { waitUntil: 'networkidle' });
  await p.locator('#rName').fill('E2E Shopper');
  await p.locator('#rEmail').fill(email);
  await p.locator('#rPass').fill('e2e-password-123');
  await p.getByRole('button', { name: 'Create account' }).click();
  const codeBox = p.getByLabel('6-digit code');
  if (await codeBox.waitFor({ timeout: 8000 }).then(() => true, () => false)) {
    const mail = await waitForMail(email, /code/i);
    assert.ok(mail, 'code email arrived');
    await codeBox.fill(mail.text.match(/\b(\d{6})\b/)[1]);
    await p.getByRole('button', { name: 'Verify' }).click();
  }
  await p.waitForURL(/\/account/);
  await p.getByText('Signed in as').waitFor();
  await p.goto(BASE + '/account?tab=addresses', { waitUntil: 'networkidle' });
  await p.locator('#aName').fill('E2E Shopper');
  await p.locator('#aPhone').fill('03001234567');
  await p.locator('#aAddr').fill('House 1, Street 2, Gulshan');
  await p.getByRole('button', { name: 'Add address' }).click();
  await p.locator('li', { hasText: 'House 1, Street 2' }).first().waitFor();
  await p.getByRole('button', { name: 'Log out' }).click();
  await p.waitForURL(BASE + '/');
  await p.context().close();
  noErrors('account');
});

test('contact form sends a message', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/contact', { waitUntil: 'networkidle' });
  await p.locator('#ct-name').fill('E2E Visitor');
  await p.locator('#ct-email').fill(`e2e-${uid()}@example.com`);
  await p.locator('#ct-subject').fill('Question');
  await p.locator('#ct-message').fill('Do you deliver to Hyderabad on weekends?');
  await p.getByRole('button', { name: 'Send message' }).click();
  await p.getByText(/Your message has been sent/).waitFor();
  await p.context().close();
  noErrors('contact form');
});

test('search suggestions: type, move with the arrow keys, Enter opens the toy', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  const box = p.getByRole('combobox', { name: 'Search toys' });
  await box.fill('teddy');
  const list = p.getByRole('listbox', { name: 'Search suggestions' });
  await list.waitFor();
  const first = list.getByRole('option').first();
  assert.match(await first.textContent(), /teddy/i);
  assert.ok(await list.getByRole('option', { name: /See all/ }).isVisible(), '"See all results" at the end');
  await box.press('ArrowDown');
  assert.equal(await first.getAttribute('aria-selected'), 'true');
  await box.press('Enter');
  await p.waitForURL(/\/product\//);
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await box.fill('zzqqxx');
  await p.getByText(/No toys found for/).first().waitFor();
  await box.press('Escape');
  await list.waitFor({ state: 'hidden' });
  await p.context().close();
  noErrors('search suggestions');
});

test('wishlist: heart on a card, count in the header, wishlist page, remove', async () => {
  const p = await page('phone');
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  const card = p.locator('main article').first();
  const name = (await card.locator('h3').textContent()).trim();
  await card.getByRole('button', { name: /Save .* to your wishlist/ }).click();
  await p.getByText('Saved to your wishlist').waitFor();
  await p.getByRole('link', { name: 'Wishlist, 1 toy' }).waitFor();
  await p.goto(BASE + '/wishlist', { waitUntil: 'networkidle' });
  await p.locator('main article').first().waitFor();
  assert.equal((await p.locator('main article h3').first().textContent()).trim(), name);
  await p.locator('main article').first().getByRole('button', { name: /Remove .* from your wishlist/ }).click();
  await p.getByRole('heading', { name: 'Your wishlist is empty' }).waitFor();
  await p.context().close();
  noErrors('wishlist');
});

test('compare: add two toys from their pages, see them side by side, remove one', async () => {
  const p = await page('laptop');
  for (const slug of ['bath-duck-trio', 'rainbow-stacking-rings']) {
    await p.goto(BASE + '/product/' + slug, { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Compare', exact: true }).click();
    await p.getByRole('button', { name: 'In comparison' }).waitFor();
  }
  await p.getByRole('link', { name: /Compare\s*2/ }).click();
  await p.waitForURL(/\/compare$/);
  const table = p.getByRole('table', { name: /Comparison of 2 toys/ });
  await table.waitFor();
  assert.ok(await table.getByRole('rowheader', { name: 'Price' }).isVisible());
  await p.getByRole('button', { name: /Remove .* from comparison/ }).first().click();
  await p.getByRole('table', { name: /Comparison of 1 toy/ }).waitFor();
  await p.screenshot({ path: SHOTS + 'laptop_compare.png', fullPage: true });
  await p.context().close();
  noErrors('compare');
});

test('product page: tabs, specifications, review form, recently viewed', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/product/rainbow-stacking-rings', { waitUntil: 'networkidle' });
  assert.ok(await p.getByText('Photo coming soon').first().isVisible(), 'a toy without a photo says so');
  await p.getByRole('tab', { name: 'Specifications' }).click();
  const table = p.getByRole('tabpanel', { name: 'Specifications' });
  assert.match(await table.textContent(), /SKU\s*ZKC-BT-01/);
  await p.getByRole('tab', { name: 'Specifications' }).press('ArrowRight');
  assert.equal(await p.getByRole('tab', { name: /Reviews/ }).getAttribute('aria-selected'), 'true', 'arrow keys move between tabs');
  await p.getByRole('button', { name: 'Write a review' }).click();
  await p.getByRole('button', { name: 'Send review' }).click();
  await p.getByText('Please choose 1 to 5 stars.').waitFor();
  await p.getByRole('radio', { name: /5 stars/ }).check({ force: true });
  await p.locator('#rv-name').fill('E2E Parent');
  await p.locator('#rv-text').fill('Lovely bright rings, my baby enjoys stacking them.');
  await p.getByRole('button', { name: 'Send review' }).click();
  await p.getByText(/Your review of Rainbow Stacking Rings has been sent/).waitFor();
  await p.goto(BASE + '/product/wooden-shape-sorter-cube', { waitUntil: 'networkidle' });
  await p.getByRole('heading', { name: 'Recently viewed' }).waitFor();
  assert.ok(await p.locator('section', { has: p.getByRole('heading', { name: 'Recently viewed' }) }).locator('h3', { hasText: 'Rainbow Stacking Rings' }).isVisible());
  await p.locator('a[href="#reviews"]').first().click();
  await p.waitForFunction(() => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.startsWith('Reviews'));
  await p.context().close();
  noErrors('product page details');
});

test('category page: banner with types; a type opens the filtered list', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/category/baby-toddler', { waitUntil: 'networkidle' });
  await p.getByRole('list', { name: 'Types of Baby & Toddler' }).getByRole('link', { name: /Bath toys/ }).click();
  await p.waitForURL(/\/category\/baby-toddler\?sub=bath-toys/);
  assert.equal((await p.locator('h1').textContent()).trim(), 'Bath toys');
  assert.ok(await p.getByRole('button', { name: /Remove filter: Bath toys/ }).isVisible());
  await p.context().close();
  noErrors('category page');
});

test('quick view: opens from a card with the real price and options, adds to the bag', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/shop?stock=in', { waitUntil: 'networkidle' });
  const card = p.locator('main article').first();
  const name = (await card.locator('h3').textContent()).trim();
  await card.hover();
  await card.getByRole('button', { name: /^Quick view/ }).click();
  const dlg = p.getByRole('dialog', { name: `Quick view: ${name}` });
  await dlg.waitFor();
  const add = dlg.getByRole('button', { name: /Add to bag/ });
  if (await dlg.getByRole('group', { name: 'Quantity' }).count()) {
    await add.click();
    await p.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2') || '{"items":{}}').items || {}).length > 0);
  }
  await p.keyboard.press('Escape');
  await dlg.waitFor({ state: 'detached' });
  await p.context().close();
  noErrors('quick view');
});

test('gift finder and collections: choices give real in-stock toys; a collection is a filtered list', async () => {
  const p = await page('laptop');
  await p.goto(BASE + '/gift-finder', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /3–5 years/ }).click();
  await p.waitForURL(/age=3-5/);
  await p.getByRole('button', { name: 'Rs 1,000 – 2,500' }).click();
  await p.waitForURL(/budget=1-2500/);
  await p.getByText(/gift ideas? in stock/).waitFor();
  const prices = await p.locator('main article').evaluateAll((els) => els.map((e) => Number((e.textContent.match(/Rs ([\d,]+)/) || [])[1]?.replace(/,/g, ''))));
  assert.ok(prices.length > 0 && prices.every((x) => x >= 1000 && x <= 2500), `prices within the budget (${prices})`);
  await p.goto(BASE + '/collections', { waitUntil: 'networkidle' });
  await p.getByRole('link', { name: /STEM starters/ }).click();
  await p.waitForURL(/\/collections\/stem-starters$/);
  assert.equal((await p.locator('h1').textContent()).trim(), 'STEM starters');
  await p.context().close();
  noErrors('gift finder and collections');
});

// ---------- Admin portal ----------
async function adminLogin(p, email = ADMIN.email, password = ADMIN.password, next = '/admin') {
  await p.goto(BASE + next, { waitUntil: 'networkidle' });
  await p.waitForURL(/\/admin\/login/);
  await p.locator('#le').fill(email);
  await p.locator('#lp').fill(password);
  await p.getByRole('button', { name: 'Log in' }).click();
  await p.waitForURL((u) => u.pathname === next);
}

test('admin: the server sends visitors to the login page and back; every screen opens at laptop and phone widths', async () => {
  for (const size of ['laptop', 'phone']) {
    const p = await page(size);
    const r = await p.goto(BASE + '/admin/orders', { waitUntil: 'networkidle' });
    assert.match(p.url(), /\/admin\/login\?next=%2Fadmin%2Forders/, 'not logged in → login page');
    assert.equal(r.status(), 200);
    await adminLogin(p, ADMIN.email, ADMIN.password, '/admin/orders');
    for (const s of ['', '/orders', '/payments', '/customers', '/coupons', '/products', '/products/new', '/products/import', '/inventory', '/categories', '/brands', '/reviews', '/banners', '/pages', '/messages', '/subscribers', '/settings', '/users', '/audit', '/account']) {
      const res = await p.goto(BASE + '/admin' + s, { waitUntil: 'networkidle' });
      assert.equal(res.status(), 200, s);
      assert.ok(await p.locator('h1').first().isVisible(), `${s || '/'} (${size}) has its heading`);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `admin${s} (${size}) has no sideways scrolling (${overflow}px)`);
      if (['', '/orders', '/products', '/settings'].includes(s)) await p.screenshot({ path: `${SHOTS}admin_${size}${s.replace('/', '_') || '_dashboard'}.png` });
    }
    await p.context().close();
  }
  noErrors('admin screens');
});

test('admin: add a brand and a product with two options; the shop asks for a choice; bulk hide; delete', async () => {
  const p = await page('laptop');
  await adminLogin(p);
  const brand = 'E2E Brand ' + uid();
  await p.goto(BASE + '/admin/brands', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Add brand' }).click();
  await p.locator('#bn').fill(brand);
  await p.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await p.getByText(brand).first().waitFor();

  const sku = 'E2E-' + uid().toUpperCase();
  await p.goto(BASE + '/admin/products/new', { waitUntil: 'networkidle' });
  await p.locator('#pf-name').fill('E2E Option Toy ' + sku);
  await p.locator('#pf-sku').fill(sku);
  await p.locator('#pf-desc').fill('A toy made by the browser test.');
  await p.locator('#pf-price').fill('1500');
  await p.locator('#pf-cat').selectOption({ index: 1 });
  await p.locator('#pf-brand').selectOption({ label: brand });
  for (const [i, [name, stock]] of [['Red', '3'], ['Blue', '4']].entries()) {
    await p.getByRole('button', { name: 'Add option' }).click();
    if (i === 0) await p.locator('#pf-vlabel').fill('Colour');
    await p.getByLabel('Option name', { exact: true }).nth(i).fill(name);
    await p.getByLabel('Option stock').nth(i).fill(stock);
  }
  await p.getByRole('button', { name: 'Add product' }).last().click();
  await p.waitForURL(/\/admin\/products\/\d+$/);
  const id = p.url().match(/(\d+)$/)[1];
  await p.getByText(/Stock\s*7\s*– the total of the options/).waitFor();
  const saved = await p.evaluate(async (id) => (await (await fetch('/api/admin/products/' + id, { headers: { 'X-Requested-With': 'zeekaboo-admin' } })).json()), id);
  assert.equal(saved.stock, 7, 'the server keeps product stock = total of the options');
  await p.screenshot({ path: SHOTS + 'admin_product_form.png', fullPage: true });

  // the shop: the product page asks for a colour before adding to the bag
  const shop = await page('laptop');
  const slug = await p.locator('#pf-slug').inputValue();
  await shop.goto(BASE + '/product/' + slug, { waitUntil: 'networkidle' });
  await shop.getByRole('button', { name: /Add to bag/ }).click();
  await shop.getByText('Please choose a colour.').waitFor();
  await shop.getByRole('button', { name: 'Blue' }).click();
  await shop.getByRole('button', { name: /Add to bag/ }).click();
  await shop.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('zk-cart-v2') || '{"items":{}}').items || {}).some((k) => k.includes(':')));
  await shop.context().close();

  // bulk: hide it from the list, then delete it from its page
  await p.goto(BASE + '/admin/products?q=' + sku, { waitUntil: 'networkidle' });
  await p.getByRole('checkbox', { name: 'Select row' }).first().check();
  await p.getByRole('region', { name: 'Bulk actions' }).getByRole('button', { name: 'Hide' }).click();
  await p.getByText('1 product updated.').waitFor();
  await p.locator('table').getByText('Hidden', { exact: true }).waitFor();
  await p.goto(BASE + '/admin/products/' + id, { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Delete' }).first().click();
  await p.getByRole('alertdialog').getByRole('button', { name: /Delete/ }).click();
  await p.waitForURL(/\/admin\/products(\?.*)?$/);
  await p.context().close();
  noErrors('admin product with options');
});

test('admin roles: a staff account does not see owner sections and the server refuses them', async () => {
  const owner = await page('laptop');
  await adminLogin(owner);
  const email = `e2e-staff-${uid()}@example.com`;
  await owner.goto(BASE + '/admin/users', { waitUntil: 'networkidle' });
  await owner.getByRole('button', { name: 'Add admin' }).first().click();
  await owner.locator('#nu-n').fill('E2E Staff');
  await owner.locator('#nu-e').fill(email);
  await owner.locator('#nu-p').fill('staff-password-123');
  await owner.locator('#nu-r').selectOption('staff');
  await owner.getByRole('dialog').getByRole('button', { name: 'Add admin' }).click();
  await owner.getByText(email).first().waitFor();

  const staff = await page('laptop');
  await adminLogin(staff, email, 'staff-password-123');
  const nav = staff.getByRole('navigation', { name: 'Admin' });
  assert.ok(await nav.getByRole('link', { name: 'Orders' }).isVisible(), 'staff sees Orders');
  for (const hidden of ['Store settings', 'Admin users', 'Payments', 'Audit log', 'Discount codes']) assert.equal(await nav.getByRole('link', { name: hidden }).count(), 0, `staff menu has no ${hidden}`);
  await staff.goto(BASE + '/admin/settings', { waitUntil: 'networkidle' });
  await staff.getByRole('heading', { name: 'No access' }).waitFor();
  const api = await staff.evaluate(async () => (await fetch('/api/admin/settings', { headers: { 'X-Requested-With': 'zeekaboo-admin' } })).status);
  assert.equal(api, 403, 'the server refuses settings to staff');
  await staff.context().close();

  // the owner sees the staff login in the audit log
  await owner.goto(BASE + '/admin/audit', { waitUntil: 'networkidle' });
  await owner.getByText(email).first().waitFor();
  await owner.context().close();
  noErrors('admin roles');
});

test('admin orders: a shop order is confirmed and marked paid, a partial refund is recorded, too much is refused', async () => {
  const shop = await page('laptop');
  await addFirstToyToCart(shop);
  await shop.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await fillCheckout(shop, `e2e-${uid()}@example.com`);
  await shop.getByLabel('Cash on delivery').check();
  await shop.getByRole('button', { name: 'Place order' }).click();
  await shop.waitForURL(/\/order\/.+\?t=/);
  const number = decodeURIComponent(new URL(shop.url()).pathname.split('/')[2]);
  await shop.context().close();

  const p = await page('laptop');
  await adminLogin(p, ADMIN.email, ADMIN.password, '/admin/orders');
  await p.getByRole('searchbox').fill(number);
  await p.waitForURL(new RegExp('q=' + number));
  await p.locator('table').getByText(number).click();
  await p.waitForURL(/\/admin\/orders\/\d+$/);
  await p.locator('#ust').selectOption('confirmed');
  await p.locator('#upy').selectOption('paid');
  await p.getByRole('button', { name: 'Save changes' }).click();
  await p.getByRole('button', { name: 'Record refund' }).waitFor();
  await p.getByRole('button', { name: 'Record refund' }).click();
  const dlg = p.getByRole('dialog', { name: 'Record a refund' });
  await dlg.locator('#rfAmount').fill('999999');
  await dlg.getByRole('button', { name: 'Record refund' }).click();
  await dlg.getByRole('alert').waitFor(); // more than the order total is refused by the server
  await dlg.locator('#rfAmount').fill('100');
  await dlg.locator('#rfRef').fill('E2E-REF');
  await dlg.getByRole('button', { name: 'Record refund' }).click();
  await dlg.waitFor({ state: 'detached' });
  await p.getByText(/E2E-REF/).first().waitFor();
  await p.getByText(/−\s*Rs 100/).first().waitFor();
  await p.screenshot({ path: SHOTS + 'admin_order_refund.png', fullPage: true });
  await p.context().close();
  noErrors('admin order and refund');
});
