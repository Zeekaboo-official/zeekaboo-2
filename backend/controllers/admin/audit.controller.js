// Admin: the audit log – who changed what in the admin portal, and admin log-ins (database/migrations/010).
const { query } = require('../../db');
const { str, int } = require('../../utils/helpers');
const { hasAudit } = require('../../middleware/permissions');

exports.list = async (req, res) => {
  if (!(await hasAudit())) return res.json({ items: [], total: 0, page: 1, limit: 50, ready: false });
  const params = []; const where = [];
  if (req.query.entity) { params.push(str(req.query.entity, 40)); where.push(`entity = $${params.length}`); }
  if (req.query.admin) { params.push(int(req.query.admin)); where.push(`admin_id = $${params.length}`); }
  if (req.query.action) { params.push(str(req.query.action, 20)); where.push(`action = $${params.length}`); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const page = Math.max(1, int(req.query.page, 1)); const limit = 50;
  const [rows, count] = await Promise.all([
    query(`SELECT id, admin_id, admin_email, action, entity, entity_id, summary, ip, created_at FROM admin_audit ${w} ORDER BY id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
    query(`SELECT COUNT(*)::int AS n FROM admin_audit ${w}`, params),
  ]);
  res.json({ items: rows.rows, total: count.rows[0].n, page, limit, ready: true });
};
