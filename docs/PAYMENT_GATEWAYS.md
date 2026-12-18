# Payments – Configuration Guide

At checkout (section 4, "Payment method") the customer sees **two main methods**:

| Checkout choice | What happens | Can be chosen when | How the order gets "Paid" |
|---|---|---|---|
| **Online payment** (selected first) – with **PayFast** shown underneath | The customer is sent to PayFast's secure page and pays there by debit / credit card (Visa, Mastercard), JazzCash, Easypaisa or bank account | PayFast switched on **and** `PAYFAST_MERCHANT_ID` + `PAYFAST_SECURED_KEY` set | Automatically, **only** after PayFast's signed response passes the check on the server |
| **Cash on Delivery** | PayFast part disappears; the order is placed straight away | Switched on | You mark it **Paid** after the rider collects the money |
| *Bank transfer* (optional third method) | Account details shown | Switched on **and** account details entered in Settings – otherwise not listed | You check the transaction ID / screenshot and mark it **Paid** |

Each method is switched on in **Admin → Settings → Payments**. If Online payment is switched on but the PayFast keys are
missing, it is shown greyed out ("Not available yet"), Cash on Delivery is selected instead, and the server refuses
online-payment orders. The order timeline records "Order placed (Online payment via PayFast)".

Card numbers and CVV are typed **only on PayFast's page**: the shop never shows a card form and never receives or
stores card details. A double click or a refresh cannot create a second order, and a PayFast payment is recorded
only once even if PayFast sends its notification several times.

**What your PayFast merchant account must have:** card acceptance (Visa / Mastercard) enabled. PayFast decides which
instruments appear on its page for your merchant account; if customers don't see cards there, ask PayFast to enable card
payments on your Merchant ID. Nothing in the website can switch that on.

## Rules the code follows

- No order is ever marked paid by the browser or by a redirect alone. The server recomputes PayFast's `validation_hash`, which is `sha256(basket_id|secured_key|merchant_id|err_code)`, and compares it in constant time. A forged or unsigned message is logged and ignored. This was tested.
- If PayFast reports an amount that does not match the order total, the order is marked **failed**, not paid.
- Every gateway message is saved in `payment_logs`. You can see them in the order page under "PayFast log".
- Each payment has a row in the `payments` table. `verified = 1` is set only after a valid gateway signature, or when an admin marks the payment paid.
- No credentials are in the code. They come only from environment variables.
- Online orders that stay unpaid for 24 hours are cancelled automatically, and their stock is returned.

## Activating PayFast (Pakistan)

PayFast is run by APPS. It accepts Visa and Mastercard cards, JazzCash, Easypaisa, UPaisa and bank accounts on one secure page.

1. Apply for a merchant account at https://gopayfast.com. You will need your CNIC, business details and bank account. PayFast will give you:
   - **Merchant ID**
   - **Secured Key**
   - Sandbox (test) access first, then live access after approval.
2. Give PayFast these addresses if they ask for them. The app also sends them with every payment:
   - Success / failure return URL: `https://zeekaboo.com/pay/payfast/return`
   - Checkout / IPN (server notification) URL: `https://zeekaboo.com/pay/payfast/ipn`
3. **On Cloudflare:** Workers & Pages → zeekaboo-final → Settings → Variables and Secrets → add the secrets
   `PAYFAST_MERCHANT_ID` and `PAYFAST_SECURED_KEY`. `PAYFAST_MODE` (`sandbox` / `live`), `PAYFAST_MERCHANT_NAME` and `BASE_URL`
   are in `wrangler.jsonc` → `vars`. Then redeploy (docs/CLOUDFLARE_DEPLOYMENT.md, step 8).
   **On your computer (`npm run dev:node`, testing only):** add them to `.env`:
   ```
   PAYFAST_MERCHANT_ID=your-merchant-id
   PAYFAST_SECURED_KEY=your-secured-key
   PAYFAST_MERCHANT_NAME=Zeekaboo
   PAYFAST_MODE=sandbox        # live once PayFast approves you
   BASE_URL=https://zeekaboo.com
   ```
4. In **Admin → Settings → Payments**, tick "PayFast: Debit card, Credit card, JazzCash, Easypaisa". The Settings page will now say "PayFast is connected (sandbox mode)", and at checkout Debit card, Credit card and PayFast can be chosen.
5. **Test in sandbox:**
   - Place an order, choose online payment, pay with PayFast's test details, and check that the order page says "Payment received".
   - Place a second order and cancel the payment. Check that it says "Payment was not completed".
6. Switch `PAYFAST_MODE=live` and do one small real payment.

## Confirm with PayFast before going live

PayFast Pakistan does not publish a public API reference (searched December 2026: no public developer site for the
APPS gateway). The integration follows the flow described by PayFast's merchant integration guide and matches the
open-source integrations listed below. All PayFast specifics are in one file, `backend/services/payments/payfast.js`.
**Ask PayFast to confirm these against the guide for your merchant account** before setting `PAYFAST_MODE=live`:

| # | What to confirm | What the code does now |
|---|---|---|
| 1 | Token endpoint and fields | `POST /Ecommerce/api/Transaction/GetAccessToken` (form-encoded) with `MERCHANT_ID`, `SECURED_KEY`, `BASKET_ID`, `TXNAMT`, `CURRENCY_CODE=PKR`; reads `ACCESS_TOKEN` |
| 2 | Hosted checkout fields | form post to `/Ecommerce/api/Transaction/PostTransaction` with `MERCHANT_ID`, `MERCHANT_NAME`, `TOKEN`, `PROCCODE=00`, `TXNAMT`, `CUSTOMER_MOBILE_NO`, `CUSTOMER_EMAIL_ADDRESS`, `SIGNATURE`, `VERSION=MERCHANT-CART-0.1`, `TXNDESC`, `SUCCESS_URL`, `FAILURE_URL`, `BASKET_ID`, `ORDER_DATE` (Pakistan time), `CHECKOUT_URL` (server notification), `CURRENCY_CODE`, `TRAN_TYPE=ECOMM_PURCHASE` |
| 3 | Response signature | `validation_hash = sha256(basket_id \| secured_key \| merchant_id \| err_code)`, compared in constant time |
| 4 | Success codes | `err_code` `000` or `00` = paid; anything else = not paid |
| 5 | Field names in the return and notification | `basket_id`, `err_code`, `err_msg`, `validation_hash`, `transaction_id`, `transaction_amount`, `transaction_currency` (upper-case variants are accepted too) |
| 6 | Whether the notification (`CHECKOUT_URL`) is sent as POST or GET, and whether PayFast retries it | both are accepted; repeats are safe (a payment is recorded once) |
| 7 | Whether a basket ID may be reused after a failed attempt | the code never reuses one: retries use `<order>-R2`, `<order>-R3`… |
| 8 | A transaction status inquiry API for your account | **not used** (no documented endpoint). Orders whose notification never arrives stay "awaiting payment" and are cancelled after 24 h; if PayFast offers a status API, it should be added as a check before that cancellation |
| 9 | Sandbox base URL and live base URL | `https://ipguat.apps.net.pk` (sandbox) and `https://ipg1.apps.net.pk` (live) |

Sources used (none of them is an official PayFast reference, which is why the list above must be confirmed):
- [zfhassaan/payfast – Laravel package README](https://github.com/zfhassaan/payfast/blob/main/README.md)
- [imabbas8/pak-pay – Pakistani payment gateways](https://github.com/imabbas8/pak-pay)
- [rarashed/payfast-sdk on Packagist](https://packagist.org/packages/rarashed/payfast-sdk)
- Not applicable, different products with the same name: [PayFast South Africa API](https://developers.payfast.co.za/api) and [docs.payfast.solutions](https://docs.payfast.solutions/api).

### Safety rules in version 7

- The amount, the currency (PKR only), the order (the basket must belong to an order placed with PayFast) and the
  transaction (one PayFast transaction ID can pay only one order) are all checked before an order is marked paid.
  Anything that fails is saved in the payment log as `rejected` and the order is left unchanged.
- The browser's return to the shop never marks an order paid on its own. Without a valid signature the customer sees
  "We are confirming your payment" and the order page checks again every few seconds until the server notification arrives.
- Admin → Payments lists every PayFast transaction and log entry (keys and signatures are removed before display).

### How it was tested

There was no real PayFast account during development. The whole flow was tested against a **local stand-in gateway** that signs responses with the documented formula. These were tested:

- the token request;
- the redirect to the gateway;
- a successful payment, which marked the order paid and confirmed, and sent the email;
- a cancelled payment, which marked it failed;
- paying again after a failure;
- a forged IPN and a forged return link, which were both rejected and left the order unpaid;
- a correctly signed IPN, which marked the order paid.

The real PayFast sandbox has **not** been tested.

## JazzCash / Easypaisa direct, or other gateways

**Not built.** Customers can already pay with JazzCash and Easypaisa through PayFast, or by sending money to the wallet numbers you list for bank/wallet transfer.

To add a direct gateway later:

1. Create `backend/services/payments/<name>.js` with the same functions as `payfast.js`: `getAccessToken` or equivalent, `checkoutFields`, `checkoutUrl` and `verifyResponse`.
2. Register it in `backend/services/payments/index.js` and in `paymentMethods()` in `backend/services/orders.js`.
3. Add its routes in `backend/routes/payments.routes.js` and `backend/controllers/payments.controller.js`.
4. Allow `'<name>'` in the `orders_method_chk` constraint with a new migration file.
5. Add its label in `src/lib/format.ts` (`METHOD`, and `PAYOPT` if it is a new checkout choice) and its option in
   `src/components/shop/checkout/Checkout.tsx`.

What you'll need from each provider:
- **JazzCash:** Merchant ID, Password and Integrity Salt from the JazzCash merchant portal.
- **Easypaisa:** Store ID and Hash Key from Easypaisa's merchant portal.
