# Testing & Verification Report — MARUTHAM Standalone Package

**Date:** 2026-12-22  
**Package Path:** `MARUTHAM_PAYMENT_GATEWAY_PACKAGE/`  
**Environment:** Windows, Node.js (Express 5.2.1), React 19.2 / Vite 7.3.8, Headless Google Chrome (CDP)

---

## 1. Issue Found & Fixed During Build Verification

| Issue | Fix Applied | Verified |
| :--- | :--- | :--- |
| `frontend/src/services/apiClient.js` imported `'./gatewayConfig'` instead of `'../payment/gatewayConfig'`, causing Vite production build to fail. | Updated import path to `'../payment/gatewayConfig'`. | Yes (`npm run build` succeeded cleanly in 8.15s) |

---

## 2. Backend API, Security & Webhook Verification (34 / 34 Passed)

Executed against fresh isolated backend subprocesses (all temporary test records deleted afterward; zero test data included in delivered ZIP):

| # | Test Case | Result |
| :--- | :--- | :--- |
| 0 | `ADMIN_API_KEY` unset → `GET /api/admin/registrations` fails closed (`503`) | PASS (`503`) |
| 1 | `GET /health` returns `success: true` and `paymentMode: pending_credentials` | PASS |
| 2 | `GET /api/config` returns `feePerParticipant: 250`, `maxEventsPerStudent: 3`, `foodOptions: ["VEG","NON-VEG"]`, 15 events | PASS |
| 3 | Reject missing mandatory fields (`400`, all field errors present) | PASS |
| 4 | Reject invalid Indian mobile and invalid email (`400`) | PASS |
| 5 | Reject invalid `foodPreference` value (`400`) | PASS |
| 6 | Reject 4 events with exact message: *"You can register for a maximum of 3 events only. Please remove one selected event to choose another."* (`400`) | PASS |
| 7 | Reject duplicate event IDs inside single request (`400`) | PASS |
| 8 | Reject unknown event ID (`400`) | PASS |
| 9 | Register 1 event (`VEG`) ignoring spoofed client `amount: 1` → server sets `amount: 250`, `eventId: null`, `PENDING_PAYMENT`, `NOT_INITIATED` (`201`) | PASS |
| 10 | `X-Idempotency-Key` replay returns existing registration (`200`, `idempotentReplay: true`) | PASS |
| 11 | Cross-request duplicate event blocked for same student (`409`) | PASS |
| 12 | Same student registers 2 more distinct events (total 3, `NON-VEG` allowed → `201`) | PASS |
| 13 | Cross-request 4th event attempt blocked with exact max-3 message (`400`) | PASS |
| 14 | New student registers maximum 3 events (`201`) | PASS |
| 15 | `GET /api/registrations/:ref` masks PII without contact, rejects mismatch (`403`), verifies match (`200`) | PASS |
| 16 | `POST /api/payments/orders` creates `PENDING` order (`pending_credentials`, `checkoutUrl: null`, server `totalPayable: 250`) | PASS |
| 17 | Repeated **Pay Now** returns existing active `PENDING` order idempotently (`200`) | PASS |
| 18 | Untrusted browser redirect `/api/payments/callback` never marks payment `SUCCESS` (`eventId: null`) | PASS |
| 19 | Unsigned webhook rejected (`401`) | PASS |
| 20 | Invalid HMAC-SHA256 signature rejected (`401`) | PASS |
| 21 | Signed webhook with wrong `amount` rejected (`400`) | PASS |
| 22 | Signed webhook with mismatched `registrationId` rejected (`400`) | PASS |
| 23 | Signed `FAILED` webhook transitions status without generating Event ID | PASS |
| 24 | Signed `CANCELLED` webhook transitions status without generating Event ID | PASS |
| 25 | Signed `SUCCESS` webhook confirms registration and issues `MAR-2026-000001` | PASS |
| 26 | Duplicate `SUCCESS` webhook is idempotent (`200`, `idempotent: true`, keeps same Event ID) | PASS |
| 27 | Late `FAILED` webhook cannot downgrade verified `SUCCESS` (`200`, `ignored: true`) | PASS |
| 28 | Reused `transactionId` on another order rejected (`409`) | PASS |
| 29 | `POST /api/payments/orders` on already-paid registration rejected (`409`) | PASS |
| 30 | Admin auth rejects missing key (`401`) and wrong key (`403`) | PASS |
| 31 | `GET /api/admin/registrations` returns accurate stats incl. `vegCount: 1`, `nonVegCount: 2` | PASS |
| 32 | `GET /api/admin/registrations/export` CSV includes `Food Preference`, `VEG`, `NON-VEG`, `MAR-2026-000001` | PASS |
| 33 | `GET /api/admin/transactions` records all key audit events (`REGISTRATION_CREATED`, `PAYMENT_ORDER_CREATED`, `WEBHOOK_AMOUNT_MISMATCH`, `WEBHOOK_REF_MISMATCH`, `EVENT_ID_GENERATED`, `PAYMENT_VERIFIED_SUCCESS`, `DUPLICATE_CALLBACK_IGNORED`, `WEBHOOK_DOWNGRADE_IGNORED`, `MAX_EVENTS_EXCEEDED_BLOCKED`, `DUPLICATE_EVENT_BLOCKED`) | PASS |

---

## 3. Frontend Production Build

Command: `npm run build` in `MARUTHAM_PAYMENT_GATEWAY_PACKAGE/frontend/`

- Result: **PASS** (built in 8.15s, 1765 modules transformed)
- Output: `dist/index.html` (`0.82 kB`), `dist/assets/index-DG4wtcDt.css` (`14.47 kB`), `dist/assets/index-D16TqPoB.js` (`293.20 kB`)

---

## 4. Headless Chrome Responsive & UI Verification (PASS)

Tested live built frontend (`vite preview` on `127.0.0.1:5175`) connected to live backend (`127.0.0.1:5050`):

| Check | Result |
| :--- | :--- |
| Live backend connection indicator (`Backend API: Connected`) | PASS |
| Desktop (`1440×900`) layout & horizontal overflow | PASS (`overflow = -15`, no horizontal scroll) |
| Event count badge progression (`0 / 3` → `1 / 3` → `2 / 3` → `3 / 3`) | PASS |
| Clicking a 4th event while at `3 / 3` displays exact required error message | PASS |
| Removing 1 selected event unlocks selecting another (`2 / 3` → `3 / 3`, alert clears) | PASS |
| Food preference toggles `VEG` ↔ `NON-VEG` (`aria-checked` updates correctly) | PASS |
| Full submit (**Register Now**) → **Pay Now** renders honest `PENDING` order payload with QR code (`MV27-0001`) and zero fake confirmation | PASS |
| Tablet (`768×1024`) layout & horizontal overflow | PASS (`overflow = -15`) |
| Mobile (`390×844`) layout & horizontal overflow | PASS (`overflow = 0`) |
| Browser console errors | `0` |
| Uncaught page exceptions | `0` |
| Secret & main-repo coupling scan across all 53 package source files | `0` hits |

---

## 5. Pending / Not Executed in This Environment

These checks require either a manual Windows desktop session or live credentials from the bank:

- **Manual Windows Explorer double-click GUI test of `RUN.bat`:** Script syntax, path handling, Node/npm checks, `.env` initialization, dependency install checks, and health checks were authored and reviewed; interactive double-click launch of separate CMD windows was not executed in this headless session.
- **Live bank UAT / Sandbox checkout flow:** Blocked pending bank-supplied credentials (`BANK_MERCHANT_ID`, `BANK_MERCHANT_KEY`, `BANK_API_SECRET`, `BANK_GATEWAY_URL`, `BANK_API_ENDPOINT`, `BANK_WEBHOOK_SECRET`, `BANK_VERIFY_ENDPOINT`).
- **Live HTTPS return URL / callback / webhook delivery & settlement reconciliation:** To be tested once hosted on staging domains and whitelisted by the bank.
- **Admin Preview UI interactive browser click-through:** Protected backend endpoints (`/api/admin/*`) and CSV export were fully verified via API tests; manual visual entry of `ADMIN_API_KEY` at `/#admin` can be checked locally after setting `ADMIN_API_KEY` in `backend/.env`.
- **Event Catalog Count Check (15 vs 14):** Confirm with college management whether all 15 competitions in `maruthamEvents.json` should remain active.
