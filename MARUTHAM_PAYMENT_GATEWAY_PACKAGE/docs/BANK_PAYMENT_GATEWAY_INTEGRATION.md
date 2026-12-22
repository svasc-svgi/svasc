# Bank Payment Gateway Integration Guide

**Project:** Marutham – Vibrance 27 (National Level Inter-Collegiate Cultural Fest)  
**Organiser:** Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobichettipalayam, Erode – 638455  
**Event Date:** 29 January 2027 (Reporting Time: 9:00 AM)  
**Package Mode:** `pending_credentials` (no bank provider assumed; zero fake payment success)

---

## 1. Project Overview & Architecture

This standalone package isolates the complete MARUTHAM registration form and payment backend from the main SVASC website so the bank technical team can review, test, and integrate the payment gateway independently.

- **`frontend/` (React 19 + Vite 7, port `5175`)**: Public registration UI collecting student details, college information, strict max-3 event selection, food preference (`VEG` / `NON-VEG`), summary, and payment initiation/status view. Contains **zero secrets**.
- **`backend/` (Express 5 + Node.js, port `5050`)**: Server-side authority for validation, fee calculation, cross-request event cap enforcement, order creation, HMAC-SHA256 webhook verification, unique Event ID assignment (`MAR-2026-000001`), audit logging, and protected admin exports.
- **Storage**: Atomic file-backed JSON store (`backend/data/store.json`) for local review, with a ready-to-adopt production schema in [`../backend/models/mongodb.schema.js`](../backend/models/mongodb.schema.js).

---

## 2. Pending Requirements from the Bank

The following items are **NOT** hardcoded or assumed. Once supplied by the bank, configure them strictly in **`backend/.env`** (never in `frontend/`):

| Environment Variable | Required For | Current State |
| :--- | :--- | :--- |
| `BANK_GATEWAY_NAME` | Provider identifier in orders & logs | `pending_bank_confirmation` |
| `BANK_MERCHANT_ID` | Merchant identity for order creation | Empty (pending) |
| `BANK_MERCHANT_KEY` | API key / public merchant key (server-side) | Empty (pending) |
| `BANK_API_SECRET` | Private API secret for bank server calls | Empty (pending) |
| `BANK_GATEWAY_URL` | Hosted checkout base URL | Empty (pending) |
| `BANK_API_ENDPOINT` | Server-to-server order creation API | Empty (pending) |
| `BANK_WEBHOOK_SECRET` | HMAC-SHA256 secret for webhook verification | Empty (pending) |
| `BANK_VERIFY_ENDPOINT` | Server-to-server transaction status enquiry API | Empty (pending) |
| `PAYMENT_RETURN_URL` | Browser return URL after hosted checkout | `http://localhost:5175/payment/return` (update to HTTPS domain in prod) |
| `PAYMENT_CALLBACK_URL` | Optional browser redirect landing endpoint | `http://localhost:5050/api/payments/callback` (update to HTTPS domain in prod) |
| `PAYMENT_WEBHOOK_URL` | Trusted server-to-server webhook URL to whitelist | `http://localhost:5050/api/payments/webhook` (update to HTTPS domain in prod) |
| `BANK_SERVICE_CHARGE` | Convenience / gateway fee if applicable (INR) | `0` (`[Pending bank confirmation]`) |

Also confirm with the bank:
1. Exact signature algorithm & header name (`X-Gateway-Signature`, `X-Bank-Signature`, or bank-specific).
2. Hash input format (raw JSON request body bytes vs concatenated pipe-delimited fields).
3. Official test/UAT card/UPI credentials and IP whitelisting requirements.
4. Refund/settlement notification payload format and retry schedule.

---

## 3. Exact Integration Hooks in Source Code

All bank-specific code is isolated to **one backend file**: [`../backend/services/paymentGateway.service.js`](../backend/services/paymentGateway.service.js).

1. **`buildPaymentOrder({ registration, idempotencyKey })`**
   - Called by `POST /api/payments/orders` when the student clicks **Pay Now**.
   - Replace the pending placeholder block when `isLiveGatewayConfigured()` is `true` with the bank's official server-to-server order API call.
   - Populate `order.checkoutUrl` (HTTPS URL) and `order.gatewayReferenceId` (if returned by the bank).
   - Once `order.checkoutUrl` starts with `https://`, the frontend `launchBankCheckout(order)` in [`../frontend/src/payment/paymentService.js`](../frontend/src/payment/paymentService.js) automatically redirects the student to the bank's hosted checkout page.

2. **`verifyWebhookSignature(rawBody, signatureHeader)`**
   - Currently computes HMAC-SHA256 hex over `req.rawBody` (exact raw wire bytes captured by Express in `backend/server.js`) using `BANK_WEBHOOK_SECRET` and compares with `crypto.timingSafeEqual`.
   - Adapt only if the bank uses a different digest format (e.g., Base64, uppercase hex, HMAC-SHA512, or RSA public-key verification). **Must always fail closed.**

3. **`verifyWithBankServer({ orderId })`**
   - Called by `POST|GET /api/payments/callback` when a student's browser returns from checkout.
   - Implement the bank's official status enquiry API (`BANK_VERIFY_ENDPOINT`) here so browser redirects verify transaction status directly with the bank's server if a webhook arrives slightly later.

---

## 4. Authoritative Fee & Business Rules

- **Base Registration Fee:** Configured via `FEE_PER_PARTICIPANT=250` (INR) — editable in `backend/.env` and mirrored for display from `GET /api/config`.
- **Bank Service Charge:** Configured via `BANK_SERVICE_CHARGE=0` (INR) — clearly flagged as pending bank confirmation until confirmed.
- **Total Payable:** Calculated **strictly on the backend**: `totalPayable = amount + serviceCharge`. Any `amount` field submitted by the browser is ignored.
- **Strict Maximum 3 Events Rule:**
  - Enforced in frontend (`EventSelector.jsx` + `registrationValidation.js`) AND backend (`registration.controller.js`).
  - Hard-capped in `backend/config/env.js`: `Math.min(3, Math.max(1, Number(process.env.MAX_EVENTS_PER_STUDENT || 3)))`.
  - Exact error message returned when a 4th event is attempted:
    `"You can register for a maximum of 3 events only. Please remove one selected event to choose another."`
  - Duplicate event IDs in one request (`400`), unknown event IDs (`400`), and cross-request repeat attempts by the same student (`email`, `mobile`, or `collegeName + collegeIdNumber`) are blocked (`409` overlap / `400` combined > 3).
- **Food Preference:** Required single-select field (`VEG` or `NON-VEG`), validated server-side, saved with the registration, displayed in Admin Preview, and included in CSV export.

---

## 5. Internal Reference ID vs Permanent Event ID

| Identifier | Example | When Assigned | Meaning |
| :--- | :--- | :--- | :--- |
| `registrationId` | `MV27-0001` | When student clicks **Register Now** | Pending internal reference (`PENDING_PAYMENT`). **Not** confirmed. |
| `orderId` | `ORD-MV27-0001-A1B2C3D4` | When student clicks **Pay Now** | Bank payment order identifier (`PENDING`). |
| `eventId` | `MAR-2026-000001` | **Strictly after verified `SUCCESS` webhook** | Permanent unique confirmation ID for gate entry, QR code, and certificates. |

If a payment fails or is cancelled, `eventId` remains `null`. Duplicate `SUCCESS` webhooks are idempotent and **never** generate a second Event ID.

---

## 6. Webhook Payload & Signature Verification Contract

The backend endpoint `POST /api/payments/webhook` currently accepts JSON payloads signed with HMAC-SHA256 over the **exact raw request body bytes**:

- **Signature Header Checked:** `X-Gateway-Signature` (also checks `X-Bank-Signature` or `X-Razorpay-Signature`).
- **Expected Header Value:** Lowercase hex HMAC-SHA256 of raw JSON body using `BANK_WEBHOOK_SECRET`.
- **Expected JSON Fields:**
  ```json
  {
    "orderId": "ORD-MV27-0001-A1B2C3D4",
    "registrationId": "MV27-0001",
    "amount": 250,
    "status": "SUCCESS",
    "transactionId": "BANKTXN123456789",
    "gatewayReferenceId": "PGREF987654321"
  }
  ```
- **Accepted Statuses:** `SUCCESS` (aliases: `PAID`, `CAPTURED`), `FAILED`, `CANCELLED`, `REFUNDED`.
- **Server-Side Checks Executed Before Mutating State:**
  1. Valid HMAC signature (timing-safe comparison; returns `401` if missing/invalid).
  2. Valid `orderId` and status (`400` / `404`).
  3. `registrationId` matches the stored order (`400` on mismatch).
  4. `amount` matches `order.totalPayable` exactly (`400` on mismatch). *(Before go-live, confirm the bank always sends `amount` and optionally reject webhooks where `amount === undefined`.)*
  5. `transactionId` is not already assigned to another order (`409` on collision).
  6. Duplicate `SUCCESS` returns `200` with `idempotent: true` (no state mutation).
  7. Already-`SUCCESS` orders cannot be downgraded to `FAILED` or `CANCELLED` (`200` with `ignored: true`).

---

## 7. Security Checklist

- [x] Zero bank credentials or secrets hardcoded anywhere in source code.
- [x] Zero secrets placed in `frontend/` or `VITE_*` variables.
- [x] Server computes authoritative fee; ignores client-submitted amounts.
- [x] Timing-safe HMAC-SHA256 webhook verification over raw wire bytes (fails closed).
- [x] Untrusted browser redirects (`/api/payments/callback`) never mark payments `SUCCESS`.
- [x] Idempotency keys and active-order reuse prevent duplicate orders from double-clicks.
- [x] Downgrade protection prevents late `FAILED`/`CANCELLED` webhooks from reverting `SUCCESS`.
- [x] Atomic temp-file write + in-process transaction mutex (`registrationStore.js`).
- [x] Protected `/api/admin/*` endpoints fail closed (`503` if `ADMIN_API_KEY` unset, `401` missing, `403` wrong).
- [x] Security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`).
- [x] Rate limiting on write endpoints (`30 req/min` per IP).
- [ ] **Production Before Go-Live:** Enforce HTTPS on all URLs; restrict `ALLOWED_ORIGINS` strictly to production frontend domain; migrate storage to MongoDB (`mongodb.schema.js`) with unique sparse indexes; configure persistent reverse-proxy rate limiting & backups.

---

## 8. Test vs Production Environment Variables

| Variable | Local / UAT | Production |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | `production` |
| `PAYMENT_MODE` | `pending_credentials` (or `live` in UAT with bank sandbox keys) | `live` |
| `ALLOWED_ORIGINS` | `http://localhost:5175,http://127.0.0.1:5175` | `https://<registration-subdomain>` |
| `VITE_API_URL` (`frontend/.env`) | `http://localhost:5050/api` | `https://<api-subdomain>/api` |
| `PAYMENT_RETURN_URL` | `http://localhost:5175/payment/return` | `https://<registration-subdomain>/payment/return` |
| `PAYMENT_CALLBACK_URL` | `http://localhost:5050/api/payments/callback` | `https://<api-subdomain>/api/payments/callback` |
| `PAYMENT_WEBHOOK_URL` | `http://localhost:5050/api/payments/webhook` | `https://<api-subdomain>/api/payments/webhook` |
| `ADMIN_API_KEY` | Strong local random string | Strong 48+ char CSPRNG secret in host vault |

---

## 9. Important Notes & Discrepancies

1. **Event Catalog Count (15 vs 14):** The event catalog file (`maruthamEvents.json`, copied verbatim from the main SVASC website) contains **15** competitions. While an introductory line of the original fest document mentioned 14 events, Parts B and C of the document listed 15 individual events. Confirm with the college event coordinator whether all 15 should remain active before going live.
2. **Bank Service Charge:** Currently defaulted to `0` INR pending bank confirmation of TDR / convenience fee bearer (student vs institution).
3. **Database Upgrade:** `registrationStore.js` (JSON file) is suitable for standalone testing and single-instance demos. For multi-instance or high-traffic production launch, switch to MongoDB using the reference schema in `backend/models/mongodb.schema.js`.
4. **Main SVASC Website Isolation:** This standalone package does not modify the live SVASC website (`client/` and `server/`). `foodPreference` and the standalone admin preview live inside this package; once the bank approves the integration, changes can be mirrored back to the main website repository cleanly.
5. **Webhook Retry Policy:** Confirm the bank's retry interval and ensure `POST /api/payments/webhook` responds quickly (`HTTP 200`) once state is persisted.
6. **CSV Export Formula Safety:** Admin CSV export escapes quotes/commas/newlines and adds a UTF-8 BOM for clean Excel opening; if untrusted student names are opened directly in spreadsheet apps, review leading `=`, `+`, `-`, `@` characters according to internal IT policy.
7. **Support & Settlement Fields:** `gatewayReferenceId` and `transactionId` are stored on both orders and registrations for bank reconciliation reports and admin CSV exports.
