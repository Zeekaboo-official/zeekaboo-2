// Stock changes. Every change goes through adjust(), which
//  - never lets stock go below zero (prevents overselling), and
//  - writes a row to inventory_movements (the stock history shown in Admin → Inventory).
// Products with variants (database/migrations/010): the variant's own stock is checked and changed, and the product's
// stock (the total of its variants) changes by the same amount, so lists and filters stay right.
const { HttpError } = require('../utils/errors');

// change: +n adds stock, -n removes stock. client = transaction client.
async function adjust(client, productId, change, reason, { orderId = null, adminId = null, note = '', allowPartial = false, variantId = null } = {}) {
  const r = await client.query('SELECT id, name, stock FROM products WHERE id=$1 FOR UPDATE', [productId]);
  const p = r.rows[0];
  if (!p) return null; // product was deleted – nothing to adjust
  let v = null;
  if (variantId) {
    v = (await client.query('SELECT id, name, stock FROM product_variants WHERE id=$1 AND product_id=$2 FOR UPDATE', [variantId, productId])).rows[0];
    if (!v) return null; // variant was deleted
  }
  const have = v ? v.stock : p.stock;
  const label = v ? `${p.name} (${v.name})` : p.name;
  let delta = change;
  if (have + delta < 0) {
    if (!allowPartial) throw new HttpError(have > 0 ? `Only ${have} left of "${label}". Please lower the quantity.` : `"${label}" is out of stock.`, 409);
    delta = -have;
  }
  if (v) await client.query('UPDATE product_variants SET stock=$2, updated_at=NOW() WHERE id=$1', [v.id, v.stock + delta]);
  const after = Math.max(0, p.stock + delta);
  await client.query('UPDATE products SET stock=$2, updated_at=NOW() WHERE id=$1', [productId, after]);
  if (v) {
    await client.query('INSERT INTO inventory_movements(product_id, variant_id, change_qty, stock_after, reason, note, order_id, admin_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [productId, v.id, delta, v.stock + delta, reason, String(note || '').slice(0, 255), orderId, adminId]);
  } else {
    await client.query('INSERT INTO inventory_movements(product_id, change_qty, stock_after, reason, note, order_id, admin_id) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [productId, delta, after, reason, String(note || '').slice(0, 255), orderId, adminId]);
  }
  return { before: have, after: have + delta, change: delta };
}

// Sets stock to an exact number (from the product form or the stock box), logging the difference
async function setStock(client, productId, newStock, { adminId = null, note = '', variantId = null } = {}) {
  const r = variantId
    ? await client.query('SELECT stock FROM product_variants WHERE id=$1 AND product_id=$2 FOR UPDATE', [variantId, productId])
    : await client.query('SELECT stock FROM products WHERE id=$1 FOR UPDATE', [productId]);
  if (!r.rows[0]) throw new HttpError(variantId ? 'Variant not found' : 'Product not found', 404);
  const diff = Math.max(0, newStock) - r.rows[0].stock;
  if (diff === 0) return { after: r.rows[0].stock, change: 0 };
  return adjust(client, productId, diff, diff > 0 ? 'restock' : 'adjustment', { adminId, note: note || 'Stock count updated', variantId });
}

module.exports = { adjust, setStock };
