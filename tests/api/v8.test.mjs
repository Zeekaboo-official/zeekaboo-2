// Version 8: the home page never repeats a product across its sections; gift wrapping (off by default, priced by the
// server, stored on the order); the rating filter only counts published reviews; collections and the gift finder
// have search-engine tags. Needs database/migrations/011_v8_gift_wrap.sql on the test database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Client, adminClient, customer, inStockProduct, uid } from '../support/client.mjs';

let a; const shop = new Client(); let wrapBefore;

before(async () => {
  a = await adminClient();
  wrapBefore = (await a.get('/api/admin/settings')).data.settings.giftWrap || { enabled: false, fee: 250 };
});
after(async () => { await a.put('/api/admin/settings', { giftWrap: wrapBefore }); });

test('home page: every product appears in at most one section; best sellers come from real orders', async () => {
  const h = (await shop.get('/api/home')).data;
  const ids = [...h.hero, ...h.featured, ...h.best, ...h.arrivals, ...(h.campaign && h.campaign.toy ? [h.campaign.toy] : [])].map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'no product is shown twice');
  assert.ok(h.featured.every((p) => p.featured), 'featured = top picks only');
  for (const age of ['0-2', '3-5', '6-8', '9+']) assert.equal(typeof h.ages[age].count, 'number');
  if (h.campaign) assert.ok(h.campaign.maxOff > 0 && h.campaign.saleCount > 0, 'offer figures are real');
  const boot = (await shop.get('/api/boot')).data;
  assert.equal(typeof boot.hasOffers, 'boolean');
  assert.ok(boot.categories.every((c) => 'cover' in c), 'categories carry a cover photo field (null without photos)');
});

test('gift wrapping: refused while off, priced by the server when on, stored on the order', async () => {
  const p = await inStockProduct(shop);
  await a.put('/api/admin/settings', { giftWrap: { enabled: false, fee: 300 } });
  let q = (await shop.post('/api/cart/quote', { items: [{ id: p.id, qty: 1 }], city: 'Karachi', gift_wrap: true })).data;
  assert.equal(q.giftWrapFee, 0, 'no fee while the service is off');
  assert.equal((await shop.get('/api/boot')).data.settings.giftWrap, null, 'not offered at checkout');

  await a.put('/api/admin/settings', { giftWrap: { enabled: true, fee: 300 } });
  assert.deepEqual((await shop.get('/api/boot')).data.settings.giftWrap, { fee: 300 });
  q = (await shop.post('/api/cart/quote', { items: [{ id: p.id, qty: 1 }], city: 'Karachi', gift_wrap: true })).data;
  assert.equal(q.giftWrapFee, 300);
  assert.equal(q.total, q.subtotal - q.discount + q.deliveryFee + 300);
  const o = await shop.post('/api/orders', { customer: customer(), items: [{ id: p.id, qty: 1 }], payment_option: 'cod', gift_wrap: true, gift_message: 'Happy birthday, Ali!' });
  assert.equal(o.status, 201, JSON.stringify(o.data));
  const view = (await shop.get(`/api/orders/${encodeURIComponent(o.data.number)}?t=${encodeURIComponent(o.data.token)}`)).data.order;
  assert.equal(view.gift_wrap, true);
  assert.equal(view.gift_wrap_fee, 300);
  assert.equal(view.gift_message, 'Happy birthday, Ali!');
  assert.equal(view.total, view.subtotal - view.discount + view.delivery_fee + 300, 'the order total includes the wrapping');
  const rows = (await a.get('/api/admin/orders?q=' + encodeURIComponent(o.data.number))).data.items;
  const detail = (await a.get('/api/admin/orders/' + rows[0].id)).data;
  assert.equal((detail.order || detail).gift_message, 'Happy birthday, Ali!', 'admin sees the card message');
  await a.put('/api/admin/orders/' + rows[0].id, { status: 'cancelled' }); // give the stock back
});

test('rating filter: counts only published reviews', async () => {
  const p = await inStockProduct(shop);
  const before = (await shop.get('/api/products?rating=5&limit=200')).data.items.map((x) => x.id);
  const name = 'Rating ' + uid();
  const r = await a.post('/api/admin/reviews', { name, text: 'Lovely toy, sturdy and fun.', rating: 5, product_id: p.id, published: false });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  const hidden = (await shop.get('/api/products?rating=5&limit=200')).data.items.map((x) => x.id);
  assert.deepEqual(hidden.sort(), before.sort(), 'an unpublished review changes nothing');
  const facets = (await shop.get('/api/products?facets=1&limit=1')).data.facets;
  assert.equal(typeof facets.rated, 'number');
  await a.del('/api/admin/reviews/' + (r.data.id || (await a.get('/api/admin/reviews?status=all')).data.items.find((x) => x.name === name).id));
});

test('collections and gift finder: search-engine tags; unknown collection is 404', async () => {
  const c = (await shop.get('/api/seo?path=' + encodeURIComponent('/collections/stem-starters'))).data;
  assert.match(c.title, /STEM starters/);
  assert.match(c.canonical, /\/collections\/stem-starters$/);
  assert.equal((await shop.get('/api/seo?path=' + encodeURIComponent('/collections/no-such'))).data.status, 404);
  assert.match((await shop.get('/api/seo?path=/gift-finder')).data.title, /Gift finder/);
  assert.equal((await shop.get('/collections/no-such')).status, 404);
  const sm = await shop.get('/sitemap.xml');
  assert.match(String(sm.data), /\/collections\/stem-starters/);
});
