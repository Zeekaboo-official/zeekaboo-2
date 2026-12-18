// Admin roles and what each may do, checked on the server for every admin API request.
//   owner   – everything, including store settings, payment configuration and admin users
//   manager – everything except admin users and store settings (sees payments, issues refunds, manages content)
//   staff   – day-to-day work: orders, products, stock, categories, brands, customers, reviews and messages;
//             no payments, refunds, discounts, settings, admin users or the audit log
// The admin portal hides what a role cannot use (GET /api/admin/me returns the list), but the server decides.
const { query } = require('../db');
const { HttpError } = require('../utils/errors');

const PERMS = {
  owner: ['*'],
  manager: ['dashboard', 'orders', 'products', 'inventory', 'categories', 'brands', 'customers', 'reviews', 'messages', 'subscribers',
    'coupons', 'payments', 'refunds', 'content', 'pages', 'audit'],
  staff: ['dashboard', 'orders', 'products', 'inventory', 'categories', 'brands', 'customers', 'reviews', 'messages'],
};
const ROLES = Object.keys(PERMS);

const can = (role, perm) => { const p = PERMS[role] || []; return p.includes('*') || p.includes(perm); };
const permissionsOf = (role) => (PERMS[role] || []).includes('*') ? ['*'] : PERMS[role] || [];

const requirePerm = (perm) => (req, res, next) => {
  if (!req.admin || !can(req.admin.role, perm)) return next(new HttpError('Your admin role does not allow this.', 403));
  next();
};

// ---------- Audit log (admin_audit, database/migrations/010) ----------
// Every successful change (POST, PUT, PATCH, DELETE) made through the admin API is recorded with who, what and where.
// Only the field names sent are kept – never their values – so passwords, keys and customer details stay out of it.
let auditReady = null; let auditCheckedAt = 0;
async function hasAudit() {
  if (auditReady === true) return true;
  if (Date.now() - auditCheckedAt < 60000) return auditReady;
  auditCheckedAt = Date.now();
  try { auditReady = (await query("SELECT 1 FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = 'admin_audit'")).rows.length > 0; } catch { auditReady = false; }
  return auditReady;
}
const ACTION = { POST: 'create', PUT: 'update', PATCH: 'update', DELETE: 'delete' };

async function record({ admin, action, entity, entityId = '', summary = '', ip = '' }) {
  if (!(await hasAudit())) return;
  await query('INSERT INTO admin_audit(admin_id, admin_email, action, entity, entity_id, summary, ip) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [admin ? admin.id : null, admin ? admin.email : '', String(action).slice(0, 20), String(entity).slice(0, 40), String(entityId).slice(0, 80), String(summary).slice(0, 500), String(ip || '').slice(0, 64)])
    .catch((e) => console.error('[audit] not recorded:', e.message));
}

// The row is written just before the reply is sent (not afterwards): on Cloudflare the request's database connection
// closes as soon as the reply has gone.
const auditTrail = (req, res, next) => {
  if (!ACTION[req.method]) return next();
  const send = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 400 || !req.admin) return send(body);
    const parts = req.path.split('/').filter(Boolean);
    const fields = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? Object.keys(req.body).filter((k) => !/password|secret|key|token/i.test(k)) : [];
    const summary = `${req.method} /${parts.join('/')}${fields.length ? ` (${fields.slice(0, 20).join(', ')})` : ''}${req.files && req.files.length ? ` · ${req.files.length} file(s)` : req.file ? ' · 1 file' : ''}`;
    record({ admin: req.admin, action: ACTION[req.method], entity: parts[0] || 'admin', entityId: parts[1] || '', summary, ip: req.ip }).finally(() => send(body));
    return res;
  };
  next();
};

module.exports = { PERMS, ROLES, can, permissionsOf, requirePerm, auditTrail, record, hasAudit };
