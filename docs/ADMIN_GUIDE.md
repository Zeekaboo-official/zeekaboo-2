# Admin portal guide (version 8)

Open **`/admin`** (for example `https://zeekaboo.com/admin`) and log in. The portal works on computers, tablets and
phones (on phones the menu opens from the ☰ button). Only what your **role** allows is shown, and the server checks
the role again for every action.

| Role | Can use |
|---|---|
| **Owner** | everything, including Store settings and Admin users |
| **Manager** | everything except Store settings and Admin users: orders, refunds, payments, products, inventory, categories, brands, customers, discount codes, reviews, banners, pages, messages, subscribers, audit log |
| **Staff** | day-to-day work: dashboard, orders, products, inventory, categories, brands, customers, reviews, messages (no payments, refunds, discount codes, settings, users or audit log) |

Every change saved in the portal is recorded in the **Audit log** (who, what, when, from which address – never the
values typed, so passwords and customer details stay out of it). Failed admin logins are recorded too.

## Dashboard
Real figures only: revenue, orders and average order for the last 30 days (with the change against the 30 days
before), new customers, a revenue chart per day, orders by status, latest orders, low stock, top products, top
categories and payment methods. Cancelled orders are not counted as revenue. Banners at the top point to new orders
and bank transfers waiting to be checked.

## Orders
- **List:** search (order number, name, phone, email), filter by order status, payment status and dates; **Export CSV**
  downloads the same selection.
- **Order page:** items (with the chosen option, e.g. size), totals, coupon, customer and delivery details, timeline,
  payment records, bank-transfer screenshots and the PayFast message log.
- **Update:** change the order status and payment status and add a note (the customer sees status changes on their
  order page and by email when email is set up). Cancelling asks for confirmation and returns the stock.
- **Refunds** (owner, manager): on a paid order, "Record refund" saves the amount (up to what is left), method,
  reference and reason, and can return the items to stock. A full refund sets the payment to *Refunded*. Recording a
  refund does **not** send money – pay the customer back through your bank, wallet or PayFast first.

## Payments (owner, manager)
All payment records with filters, and **Gateway messages**: every message from PayFast with whether its signature was
valid. Merchant keys and signatures are never shown. An order becomes *Paid* by PayFast only when PayFast's signed
message checks out on the server.

## Products
- **List:** search, filter by category, brand, shown/hidden and low stock. Tick rows for **bulk actions**: show, hide,
  top pick on/off, set category, set brand, change prices by a percentage, delete (products that are in orders are
  skipped – hide them instead).
- **Product form:** name, web address, SKU, category and type, brand, descriptions, key features, specifications, price
  and "was" price (sale), stock, ages, badge, tags, search-engine title and description, shown/hidden.
- **Options** (size, colour…): add an option label and one row per option with its own SKU, price, "was" price and
  stock. The product's stock is then the total of its options, and customers must choose one.
- **Photos** (after the first save): upload several at once, move them earlier/later, make one the main photo, add a
  description (alt text) and credit, replace or delete. Photos are resized automatically.
- **Import:** a CSV of products (checked first, then imported) and **photos by SKU** (`ZKC-BT-01.jpg`, `ZKC-BT-01-2.jpg`…).

## Inventory
Stock of every product and option (all, low, sold out), units waiting in open orders, and **Adjust stock** with a
reason (restock, damaged, return, correction) and note. **Stock history** lists every change with its reason.

## Categories and brands
Categories: add, edit, show/hide, change the order (arrows), image, and manage each category's **types**
(rename or remove a type everywhere). Brands: add, edit, logo, feature on the home page.

## Customers
Accounts with their orders and amount spent, saved addresses, and **Block / Unblock** (a blocked customer cannot log in).

## Discount codes (owner, manager)
Percentage or fixed amount, minimum order, number of uses, start and end dates, on/off.

## Reviews, banners, pages, messages, subscribers
- **Reviews:** publish or hide what customers send, edit, add, delete.
- **Banners** (owner, manager): the home page slides – image, texts, button and link, order.
- **Pages:** About, Shipping, Returns, Privacy, Terms, Contact and your own pages (`/page/<name>`). Blank line = new
  paragraph, a line starting with `## ` = heading, lines starting with `- ` = list.
- **Messages:** contact-form messages; mark handled or delete.
- **Subscribers:** newsletter sign-ups; export CSV or remove.

## Store settings (owner)
**Gift wrapping** (version 8): switch it on and set a price only when your team wraps orders; customers then see
"Gift wrap this order" at checkout with an optional card message, which appears on the order (highlighted in the
order page) and in the order email.

Store name and contact details, address and opening hours, delivery cities and fees, free-delivery threshold,
payment methods (Cash on Delivery, bank transfer details, PayFast on/off – the PayFast keys themselves are secrets in
Cloudflare and never appear here), announcements, SEO texts, social links and the low-stock level.

## Admin users (owner)
Add people with a role (owner, manager, staff), change roles, switch accounts off. Give each person their own account.

## My account
Change your name, email and password (10 characters or more).
