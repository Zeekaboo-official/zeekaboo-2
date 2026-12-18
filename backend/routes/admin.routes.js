// /api/admin/… – admin portal API. Everything except login needs an admin session, and each route needs the
// permission named next to it (roles and permissions: backend/middleware/permissions.js). Every successful change is
// written to the audit log.
const express = require('express');
const limit = require('../middleware/rate-limit');
const upload = require('../middleware/upload');
const { requireAdmin } = require('../middleware/auth');
const { requirePerm: can, auditTrail } = require('../middleware/permissions');
const { asyncHandler: h } = require('../utils/errors');
const auth = require('../controllers/admin/auth.controller');
const dashboard = require('../controllers/admin/dashboard.controller');
const products = require('../controllers/admin/products.controller');
const categories = require('../controllers/admin/categories.controller');
const brands = require('../controllers/admin/brands.controller');
const inventory = require('../controllers/admin/inventory.controller');
const orders = require('../controllers/admin/orders.controller');
const payments = require('../controllers/admin/payments.controller');
const customers = require('../controllers/admin/customers.controller');
const coupons = require('../controllers/admin/coupons.controller');
const pages = require('../controllers/admin/pages.controller');
const settings = require('../controllers/admin/settings.controller');
const users = require('../controllers/admin/users.controller');
const audit = require('../controllers/admin/audit.controller');
const banners = require('../services/banners');

const r = express.Router();
r.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
r.post('/login', limit.login, h(auth.login));
r.post('/logout', auth.logout);
r.use(requireAdmin);
r.use(auditTrail);

r.get('/me', h(auth.me));
r.post('/password', limit.login, h(auth.password));
r.put('/profile', h(auth.profile));
r.get('/dashboard', can('dashboard'), h(dashboard.dashboard));

// Any change saved in the admin portal: forget the cached shop start-up data and SEO tags, so the shop shows it at once
r.use((req, res, next) => {
  if (req.method !== 'GET') res.on('finish', () => { if (res.statusCode < 400) { require('../controllers/store.controller').clearBootCache(); require('../services/seo').clearCache(); } });
  next();
});

r.get('/products', can('products'), h(products.list));
r.post('/products', can('products'), h(products.create));
r.post('/products/import', can('products'), h(products.importRows));
r.post('/products/bulk', can('products'), h(products.bulk));
r.post('/products/images-by-sku', can('products'), limit.bulkUploads, upload.images(8).array('images', 8), h(products.imagesBySku));
r.get('/products/:id', can('products'), h(products.get));
r.put('/products/:id', can('products'), h(products.update));
r.patch('/products/:id', can('products'), h(products.patch));
r.delete('/products/:id', can('products'), h(products.remove));
r.post('/products/:id/images', can('products'), limit.uploads, upload.images(8).array('images', 8), h(products.addImages));
r.put('/products/:id/images/order', can('products'), h(products.orderImages));
r.patch('/products/:id/images/:imageId', can('products'), h(products.imageText));
r.put('/products/:id/images/:imageId', can('products'), limit.uploads, upload.images(1).single('image'), h(products.replaceImage));
r.delete('/products/:id/images/:imageId', can('products'), h(products.deleteImage));

r.get('/categories', can('categories'), h(categories.list));
r.post('/categories', can('categories'), h(categories.create));
r.put('/categories/order', can('categories'), h(categories.order));
r.put('/categories/:id', can('categories'), h(categories.update));
r.delete('/categories/:id', can('categories'), h(categories.remove));
r.post('/categories/:id/image', can('categories'), limit.uploads, upload.images(1).single('image'), h(categories.setImage));
r.delete('/categories/:id/image', can('categories'), h(categories.removeImage));
r.get('/categories/:id/subcategories', can('categories'), h(categories.subcategories));
r.put('/categories/:id/subcategories', can('categories'), h(categories.renameSubcategory));
r.delete('/categories/:id/subcategories', can('categories'), h(categories.removeSubcategory));

r.get('/brands', can('brands'), h(brands.list));
r.post('/brands', can('brands'), h(brands.create));
r.put('/brands/:id', can('brands'), h(brands.update));
r.delete('/brands/:id', can('brands'), h(brands.remove));
r.post('/brands/:id/logo', can('brands'), limit.uploads, upload.images(1).single('image'), h(brands.setLogo));

r.get('/inventory', can('inventory'), h(inventory.list));
r.get('/inventory/movements', can('inventory'), h(inventory.movements));
r.post('/inventory/:id/adjust', can('inventory'), h(inventory.adjust));

r.get('/orders', can('orders'), h(orders.list));
r.get('/orders.csv', can('orders'), h(orders.csv));
r.get('/orders/:id', can('orders'), h(orders.get));
r.get('/orders/:id/proof/:proofId', can('orders'), h(orders.proof));
r.put('/orders/:id', can('orders'), h(orders.update));
r.get('/orders/:id/refunds', can('refunds'), h(orders.refunds));
r.post('/orders/:id/refunds', can('refunds'), h(orders.addRefund));

r.get('/payments', can('payments'), h(payments.list));
r.get('/payments/logs', can('payments'), h(payments.logs));

r.get('/customers', can('customers'), h(customers.list));
r.get('/subscribers', can('subscribers'), h(customers.subscribers));
r.get('/subscribers.csv', can('subscribers'), h(customers.subscribersCsv));
r.delete('/subscribers/:id', can('subscribers'), h(customers.removeSubscriber));
r.get('/messages', can('messages'), h(customers.messages));
r.patch('/messages/:id', can('messages'), h(customers.messageStatus));
r.delete('/messages/:id', can('messages'), h(customers.removeMessage));
r.get('/reviews', can('reviews'), h(customers.reviews));
r.post('/reviews', can('reviews'), h(customers.addReview));
r.put('/reviews/:id', can('reviews'), h(customers.saveReview));
r.delete('/reviews/:id', can('reviews'), h(customers.removeReview));
r.get('/customers/:id', can('customers'), h(customers.get));
r.patch('/customers/:id', can('customers'), h(customers.setStatus));

r.get('/coupons', can('coupons'), h(coupons.list));
r.post('/coupons', can('coupons'), h(coupons.create));
r.put('/coupons/:id', can('coupons'), h(coupons.update));
r.delete('/coupons/:id', can('coupons'), h(coupons.remove));

r.get('/pages', can('pages'), h(pages.list));
r.put('/pages/:slug', can('pages'), h(pages.save));
r.delete('/pages/:slug', can('pages'), h(pages.remove));

// Home page banners (also part of Settings for the owner)
r.get('/banners', can('content'), h(async (req, res) => res.json({ items: await banners.listBanners({ all: true }) })));
r.put('/banners', can('content'), h(async (req, res) => res.json({ items: await banners.replaceBanners(req.body && req.body.items) })));
r.post('/banners/image', can('content'), limit.uploads, upload.images(1).single('image'), h(settings.uploadBanner));

r.get('/audit', can('audit'), h(audit.list));

// Owner only: store settings (delivery, payments, contact details…) and admin users
r.get('/settings', can('settings'), h(settings.get));
r.put('/settings', can('settings'), h(settings.save));
r.post('/uploads/banner', can('settings'), limit.uploads, upload.images(1).single('image'), h(settings.uploadBanner));
r.get('/users', can('users'), h(users.list));
r.post('/users', can('users'), h(users.create));
r.patch('/users/:id', can('users'), h(users.update));

r.use((req, res) => res.status(404).json({ error: 'Not found' }));
module.exports = r;
