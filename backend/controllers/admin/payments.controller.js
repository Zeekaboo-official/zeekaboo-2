// Admin: payment records (one per order: Cash on Delivery, bank transfer or PayFast) and the gateway's raw messages.
// Shows what PayFast sent, whether its signature checked out, and which transaction reference was recorded.
const { query, json } = require('../../db');
const { str, int } = require('../../utils/helpers');

exports.list = async (req, res) => {
  const params = []; const where = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
  if (req.query.provider) add('p.provider = ?', str(req.query.provider, 20));
  if (req.query.status) add('p.status = ?', str(req.query.status, 30));
  if (req.query.verified === '1') where.push('p.verified = TRUE');
  if (req.query.q) {
    params.push(`%${str(req.query.q, 80).replace(/[%_\\]/g, (m) => '\\' + m)}%`);
    where.push(`(o.number ILIKE $${params.length} OR p.transaction_id ILIKE $${params.length} OR o.customer_name ILIKE $${params.length})`);
  }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const [rows, count, summary] = await Promise.all([
    query(`SELECT p.id, p.order_id, o.number, o.customer_name, o.status AS order_status, p.provider, p.amount, p.currency, p.status, p.transaction_id, p.verified, p.created_at, p.updated_at,
        (SELECT COUNT(*)::int FROM payment_logs l WHERE l.order_id = p.order_id) AS messages,
        (SELECT COUNT(*)::int FROM payment_logs l WHERE l.order_id = p.order_id AND l.valid = FALSE AND l.kind IN ('ipn','return')) AS invalid_messages
      FROM payments p JOIN orders o ON o.id = p.order_id ${w} ORDER BY p.updated_at DESC, p.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*)::int AS n FROM payments p JOIN orders o ON o.id = p.order_id ${w}`, params),
    query(`SELECT provider, status, COUNT(*)::int AS n, COALESCE(SUM(amount),0)::bigint AS amount FROM payments GROUP BY provider, status ORDER BY provider, status`),
  ]);
  res.json({ items: rows.rows, total: count.rows[0].n, page, limit, summary: summary.rows });
};

// Raw gateway messages (newest first). ?order=<id> for one order, ?invalid=1 for the ones whose signature failed.
exports.logs = async (req, res) => {
  const params = []; const where = [];
  if (req.query.order) { params.push(int(req.query.order)); where.push(`l.order_id = $${params.length}`); }
  if (req.query.invalid === '1') where.push('l.valid = FALSE');
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const r = await query(`SELECT l.id, l.order_id, o.number, l.provider, l.kind, l.valid, l.payload, l.created_at
    FROM payment_logs l LEFT JOIN orders o ON o.id = l.order_id ${w} ORDER BY l.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params);
  res.json({ items: r.rows.map((l) => ({ ...l, payload: redact(json(l.payload, {})) })), page, limit });
};

// Never show secrets that a gateway might echo back
function redact(o) {
  if (!o || typeof o !== 'object') return o;
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /secured_key|secret|password|token/i.test(k) ? '••••' : v]));
}
