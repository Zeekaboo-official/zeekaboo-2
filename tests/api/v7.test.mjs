// Version 7: product variants (stock per option, price per option, checkout and cancellation), bulk product changes,
// refunds, admin roles (manager / staff limits checked on the server), the audit log, subcategory management and the
// richer dashboard. Needs database/migrations/010_v7_commerce.sql on the test database.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { Client, adminClient, customer, uid } from '../support/client.mjs';

let a; const shop = new Client(); const tag = uid(); const s = {};

before(async () => { a = await adminClient(); });

test('variants: a product with options sells per option, with its own price and stock', async () => {
  const cats = (await a.get('/api/admin/categories')).data.items;
  const sku = 'V7-' + tag.toUpperCase();
  const p = await a.post('/api/admin/products', {
    name: 'Variant Ball ' + tag, description: 'A ball in two colours.', category_id: cats[0].id, ages: ['3-5'], price: 1000, stock: 50, sku, active: true,
    variant_label: 'Colour', variants: [{ name: 'Red', sku: sku + '-R', stock: 3 }, { name: 'Blue', sku: sku + '-B', price: 1200, compare_at: 1500, stock: 1 }],
  });
  assert.equal(p.status, 201, JSON.stringify(p.data));
  const got = (await a.get('/api/admin/products/' + p.data.id)).data;
  assert.equal(got.stock, 4, 'the product stock is the total of its options (the 50 typed is not used)');
  assert.equal(got.variant_label, 'Colour');
  assert.deepEqual(got.variantOptions.map((v) => [v.name, v.price, v.stock]), [['Red', 1000, 3], ['Blue', 1200, 1]]);
  s.product = { id: p.data.id, slug: p.data.slug, red: got.variantOptions[0].id, blue: got.variantOptions[1].id };

  const d = (await shop.get('/api/products/' + p.data.slug)).data.product;
  assert.equal(d.variants.count, 2);
  assert.deepEqual([d.variants.min, d.variants.max], [1000, 1200]);
  assert.equal(d.variantOptions.find((v) => v.name === 'Blue').compare_at, 1500);

  assert.equal((await shop.post('/api/cart/quote', { items: [{ id: p.data.id, qty: 1 }] })).status, 400, 'an option must be chosen');
  const q = (await shop.post('/api/cart/quote', { items: [{ id: p.data.id, variant: s.product.blue, qty: 1 }, { id: p.data.id, variant: s.product.red, qty: 2 }] })).data;
  assert.equal(q.subtotal, 1200 + 2000, 'each option at its own price');

  const tooMany = await shop.post('/api/orders', { customer: customer(), items: [{ id: p.data.id, variant: s.product.blue, qty: 2 }], payment_option: 'cod' });
  assert.equal(tooMany.status, 409, 'stock is checked per option');
  assert.match(tooMany.data.error, /Blue/);
  const o = await shop.post('/api/orders', { customer: customer(), items: [{ id: p.data.id, variant: s.product.blue, qty: 1 }], payment_option: 'cod' });
  assert.equal(o.status, 201, JSON.stringify(o.data));
  s.order = o.data;
  const after = (await a.get('/api/admin/products/' + p.data.id)).data;
  assert.equal(after.variantOptions.find((v) => v.name === 'Blue').stock, 0);
  assert.equal(after.stock, 3);
  const pub = (await shop.get(`/api/orders/${o.data.number}?t=${o.data.token}`)).data.order;
  assert.equal(pub.items[0].variant_name, 'Blue');

  const id = (await a.get('/api/admin/orders?q=' + o.data.number)).data.items[0].id;
  s.orderId = id;
  assert.equal((await a.put('/api/admin/orders/' + id, { status: 'cancelled' })).status, 200);
  const back = (await a.get('/api/admin/products/' + p.data.id)).data;
  assert.equal(back.variantOptions.find((v) => v.name === 'Blue').stock, 1, 'cancelling returns the option\'s stock');
  assert.equal(back.stock, 4);
  const moves = (await a.get('/api/admin/inventory/movements?product=' + p.data.id)).data.items;
  assert.ok(moves.some((m) => m.variant === 'Blue' && m.change_qty === -1), 'stock history names the option');
});

test('variants: removing an option that is in orders switches it off; stock per option can be adjusted', async () => {
  const { id, red, blue } = s.product;
  const r = await a.put('/api/admin/products/' + id, {
    name: 'Variant Ball ' + tag, description: 'A ball.', price: 1000, stock: 0, sku: 'V7-' + tag.toUpperCase(), active: true,
    variant_label: 'Colour', variants: [{ id: red, name: 'Red', stock: 3 }],
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const got = (await a.get('/api/admin/products/' + id)).data;
  const blueRow = got.variantOptions.find((v) => v.id === blue);
  assert.ok(blueRow && blueRow.active === false, 'Blue was ordered once, so it is kept but switched off');
  assert.equal(got.stock, 3);
  assert.equal((await a.post(`/api/admin/inventory/${id}/adjust`, { change: 2, variant: red, reason: 'restock' })).status, 200);
  assert.equal((await a.get('/api/admin/products/' + id)).data.variantOptions.find((v) => v.id === red).stock, 5);
  assert.ok((await a.put('/api/admin/products/' + id, { name: 'X ' + tag, price: 10, variants: [{ name: 'A' }, { name: 'a' }] })).status >= 400, 'duplicate option names refused');
});

test('bulk actions: hide, show, price change (no invented "was" price), delete skips toys in orders', async () => {
  const cats = (await a.get('/api/admin/categories')).data.items;
  const ids = [];
  for (const n of [1, 2]) ids.push((await a.post('/api/admin/products', { name: `Bulk ${n} ${tag}`, description: 'x', category_id: cats[0].id, price: 1000, stock: 1, sku: `BULK-${n}-${tag}`, active: true })).data.id);
  assert.equal((await a.post('/api/admin/products/bulk', { ids, action: 'hide' })).data.changed, 2);
  assert.equal((await shop.get('/api/products?ids=' + ids.join(','))).data.total, 0);
  assert.equal((await a.post('/api/admin/products/bulk', { ids, action: 'show' })).data.changed, 2);
  await a.post('/api/admin/products/bulk', { ids, action: 'price', value: -15 });
  const p = (await a.get('/api/admin/products/' + ids[0])).data;
  assert.equal(p.price, 850);
  assert.equal(p.compare_at, null, 'a price change never invents a "was" price');
  const del = (await a.post('/api/admin/products/bulk', { ids: [...ids, s.product.id], action: 'delete' })).data;
  assert.equal(del.changed, 2);
  assert.deepEqual(del.skipped, [s.product.id], 'a toy in orders is skipped');
  assert.equal((await a.post('/api/admin/products/bulk', { ids, action: 'explode' })).status, 400);
});

test('refunds: only for paid orders, up to the total; the full amount marks the payment refunded', async () => {
  const id = s.orderId;
  assert.equal((await a.post(`/api/admin/orders/${id}/refunds`, { amount: 100, method: 'Cash' })).status, 400, 'unpaid order cannot be refunded');
  // the order stays cancelled (its option was removed meanwhile, so it could not be re-opened); the customer had paid
  assert.equal((await a.put('/api/admin/orders/' + id, { payment_status: 'paid' })).status, 200);
  const o = (await a.get('/api/admin/orders/' + id)).data.order;
  assert.equal((await a.post(`/api/admin/orders/${id}/refunds`, { amount: o.total + 1, method: 'Cash' })).status, 400, 'not more than the total');
  assert.equal((await a.post(`/api/admin/orders/${id}/refunds`, { amount: 200, method: '' })).status, 400, 'method needed');
  const part = await a.post(`/api/admin/orders/${id}/refunds`, { amount: 200, method: 'Bank transfer', reference: 'R-1', reason: 'Damaged box' });
  assert.equal(part.status, 201, JSON.stringify(part.data));
  assert.equal(part.data.full, false);
  const rest = await a.post(`/api/admin/orders/${id}/refunds`, { amount: o.total - 200, method: 'Bank transfer', restock: true });
  assert.equal(rest.data.full, true);
  const d = (await a.get('/api/admin/orders/' + id)).data;
  assert.equal(d.order.payment_status, 'refunded');
  assert.equal(d.refunds.length, 2);
  assert.ok(d.refunds.every((r) => !r.restocked), 'the cancelled order\'s items were already back in stock, so not again');
});

test('roles: staff and managers are limited on the server; the audit log records changes', async () => {
  const mk = async (role) => {
    const email = `${role}-${tag}@example.com`; const password = `${role}-password-${tag}`;
    assert.equal((await a.post('/api/admin/users', { email, name: role + ' tester', password, role })).status, 201);
    const c = new Client({ admin: true });
    const r = await c.post('/api/admin/login', { email, password });
    assert.equal(r.status, 200);
    return { c, me: r.data.admin };
  };
  const staff = await mk('staff'); const manager = await mk('manager');
  assert.ok(staff.me.permissions.includes('orders') && !staff.me.permissions.includes('payments'));
  assert.equal((await staff.c.get('/api/admin/orders')).status, 200);
  for (const path of ['/api/admin/payments', '/api/admin/coupons', '/api/admin/settings', '/api/admin/users', '/api/admin/audit']) assert.equal((await staff.c.get(path)).status, 403, `staff: ${path}`);
  assert.equal((await staff.c.post(`/api/admin/orders/${s.orderId}/refunds`, { amount: 1, method: 'Cash' })).status, 403);
  assert.equal((await manager.c.get('/api/admin/payments')).status, 200);
  assert.equal((await manager.c.get('/api/admin/audit')).status, 200);
  for (const path of ['/api/admin/settings', '/api/admin/users']) assert.equal((await manager.c.get(path)).status, 403, `manager: ${path}`);

  const log = (await a.get('/api/admin/audit?entity=products')).data;
  assert.ok(log.ready);
  assert.ok(log.items.some((x) => x.action === 'create' && x.admin_email && /POST \/products/.test(x.summary)));
  assert.ok(!JSON.stringify((await a.get('/api/admin/audit?entity=users')).data.items).includes(`staff-password-${tag}`), 'passwords are never written to the log');
  assert.ok((await a.get('/api/admin/audit?action=login')).data.items.some((x) => x.admin_email === `manager-${tag}@example.com`));
});

test('payments list, subcategory rename, category order, dashboard figures', async () => {
  const pay = (await a.get('/api/admin/payments?q=' + s.order.number)).data;
  assert.equal(pay.items[0].status, 'refunded');
  assert.ok(Array.isArray(pay.summary));
  assert.equal((await a.get('/api/admin/payments/logs?invalid=1')).status, 200);

  const cats = (await a.get('/api/admin/categories')).data.items;
  const cat = cats.find((c) => c.slug === 'baby-toddler') || cats[0];
  const subs = (await a.get(`/api/admin/categories/${cat.id}/subcategories`)).data.items;
  if (subs.length) {
    const name = subs[0].name;
    assert.equal((await a.put(`/api/admin/categories/${cat.id}/subcategories`, { from: name, to: name + ' X' })).data.changed, subs[0].products);
    assert.equal((await a.put(`/api/admin/categories/${cat.id}/subcategories`, { from: name + ' X', to: name })).status, 200);
  }
  const order = cats.map((c) => c.id);
  assert.equal((await a.put('/api/admin/categories/order', { ids: order })).status, 200);

  const d = (await a.get('/api/admin/dashboard')).data;
  assert.equal(d.days30.length, 30);
  assert.ok('average' in d.last30 && Array.isArray(d.topProducts) && Array.isArray(d.byMethod));
});
