// Online payment (PayFast): send the customer to PayFast, then receive the signed result.
// An order is marked paid ONLY when PayFast's validation_hash checks out with our secured key.
const config = require('../config');
const { query } = require('../db');
const payfast = require('../services/payments/payfast');
const orders = require('../services/orders');
const notify = require('../services/notifications');
const { esc, str, safeEqual, rs } = require('../utils/helpers');

const orderPath = (o, extra = '') => `/order/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.access_token)}${extra}`;

function page(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="robots" content="noindex"><link rel="icon" type="image/svg+xml" href="/icons/favicon.svg">
<link rel="stylesheet" href="/assets/pay.css"></head>
<body class="paypage"><main class="paybox"><p class="wordmark" aria-label="Zeekaboo">zeekaboo<span>.</span></p>${body}</main><script src="/assets/js/autosubmit.js" defer></script></body></html>`;
}

// Step 1: get a PayFast token and post the customer's browser to PayFast
exports.start = async (req, res) => {
  const o = (await query('SELECT * FROM orders WHERE number=$1', [str(req.params.number, 40)])).rows[0];
  const t = String(req.query.t || '');
  if (!o || !safeEqual(o.access_token, t)) return res.status(404).send(page('Order not found', '<h1>Order not found</h1><p><a class="btn pink" href="/">Back to shop</a></p>'));
  const back = orderPath(o);
  if (o.payment_status === 'paid' || o.payment_method !== 'payfast' || o.status === 'cancelled') return res.redirect(back);
  if (!config.payfast.enabled) {
    return res.status(503).send(page('Online payment unavailable', `<h1>Online payment is not available right now</h1><p>Your order <b>${esc(o.number)}</b> is saved. Please contact us to pay another way.</p><p><a class="btn pink" href="${esc(back)}">View order</a></p>`));
  }
  // each attempt gets its own basket id (PayFast refuses a basket it has already seen)
  const attempt = await nextAttempt(o);
  const basketId = payfast.basketFor(o, attempt);
  let accessToken;
  try {
    accessToken = await payfast.getAccessToken(basketId, o.total);
  } catch (e) {
    console.error('PayFast token failed:', e.message);
    await query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o.id, 'payfast', 'token_error', false, { message: e.message }]);
    return res.status(502).send(page('Payment error', `<h1>We could not reach the payment gateway</h1><p>Your order <b>${esc(o.number)}</b> is saved. Please try again in a minute.</p><p><a class="btn pink" href="/pay/payfast/${encodeURIComponent(o.number)}?t=${encodeURIComponent(o.access_token)}">Try again</a> <a class="btn ghost" href="${esc(back)}">View order</a></p>`));
  }
  await query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o.id, 'payfast', 'redirect', true, { amount: o.total, basket_id: basketId, attempt }]);
  const fields = payfast.checkoutFields(o, accessToken, basketId);
  const inputs = Object.entries(fields).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('');
  res.set('Cache-Control', 'no-store');
  res.send(page('Redirecting to payment…', `<h1>Taking you to secure payment…</h1><p>Order <b>${esc(o.number)}</b> · ${rs(o.total)}</p>
<form id="autosubmit" method="post" action="${esc(payfast.checkoutUrl())}">${inputs}<button class="btn pink" type="submit">Continue to payment</button></form>`));
};

// Counts payment attempts (column from database/migrations/010; without it every attempt is the first)
async function nextAttempt(o) {
  try { return (await query('UPDATE orders SET payment_attempts = payment_attempts + 1 WHERE id=$1 RETURNING payment_attempts', [o.id])).rows[0].payment_attempts; } catch (e) {
    if (e.code === '42703' || e.pgCode === '42703') return 1;
    throw e;
  }
}

// A message from PayFast (customer return or server notification). The order is marked paid ONLY when:
//  • validation_hash is correct (made with our secret SECURED_KEY, which only PayFast and this server know),
//  • the basket belongs to an order that is paid online (PayFast),
//  • the amount, when PayFast sends one, equals the order total, and the currency (when sent) is PKR,
//  • the transaction reference is not already recorded on another order.
// Every message is logged (Admin → Payments). Repeated messages are harmless: an order is marked paid once.
async function applyResult(params, kind) {
  const v = payfast.verifyResponse(params);
  const o = (await query('SELECT * FROM orders WHERE number=$1', [str(payfast.orderNumberOf(v.basketId), 40)])).rows[0];
  await query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o ? o.id : null, 'payfast', kind, v.valid, params]);
  if (!o || !v.valid) return { order: o, v };
  const note = (msg) => query('INSERT INTO payment_logs(order_id, provider, kind, valid, payload) VALUES ($1,$2,$3,$4,$5)', [o.id, 'payfast', 'rejected', false, { reason: msg, basket_id: v.basketId }]);
  if (o.payment_method !== 'payfast') { await note('order is not an online-payment order'); return { order: o, v: { ...v, success: false, rejected: true } }; }
  if (v.success) {
    const cur = params.currency_code || params.CURRENCY_CODE;
    if (cur && String(cur).toUpperCase() !== 'PKR') { await note(`currency ${cur} is not PKR`); return { order: o, v: { ...v, success: false, rejected: true } }; }
    if (v.transactionId) {
      const other = (await query("SELECT o.number FROM payments p JOIN orders o ON o.id = p.order_id WHERE p.provider='payfast' AND p.transaction_id=$1 AND p.order_id <> $2 LIMIT 1", [str(v.transactionId, 100), o.id])).rows[0];
      if (other) { await note(`transaction ${v.transactionId} is already recorded on order ${other.number}`); return { order: o, v: { ...v, success: false, rejected: true } }; }
    }
    // The amount PayFast reports (when it sends one) must match the order total
    const amt = params.transaction_amount || params.TRANSACTION_AMOUNT || params.txnamt || params.TXNAMT;
    if (amt !== undefined && Math.round(Number(amt)) !== o.total) {
      await orders.markFailedByGateway(o.id, `amount mismatch: paid ${amt}, order ${o.total}`);
      return { order: o, v: { ...v, success: false } };
    }
    if (await orders.markPaidByGateway(o.id, v.transactionId, 'PayFast')) notify.paymentConfirmed((await query('SELECT * FROM orders WHERE id=$1', [o.id])).rows[0]);
  } else {
    await orders.markFailedByGateway(o.id, `${v.errCode} ${v.message}`.trim());
  }
  return { order: o, v };
}

// Step 2: the customer comes back from PayFast (success or failure). Without a valid signature nothing changes:
// the customer sees "confirming your payment" on their order page (which checks again) – the server notification
// (step 3) can still confirm it.
exports.return = async (req, res) => {
  const params = { ...req.query, ...(req.body || {}) };
  const { order, v } = await applyResult(params, 'return');
  if (!order) return res.redirect('/track-order?payment=unverified');
  if (!v.valid) return res.redirect(orderPath(order, '&pay=pending'));
  res.redirect(orderPath(order, `&pay=${v.success ? 'ok' : 'fail'}`));
};

// Step 3: PayFast's server-to-server notification (IPN / CHECKOUT_URL)
exports.ipn = async (req, res) => {
  const { v } = await applyResult({ ...req.query, ...(req.body || {}) }, 'ipn');
  res.status(v.valid ? 200 : 400).json({ received: true, valid: v.valid });
};
