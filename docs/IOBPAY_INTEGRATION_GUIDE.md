# Indian Overseas Bank (IOBPAY) Integration Guide — SVASC MARUTHAM

**College:** Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455  
**Trust / Organisation:** `SHREE VENKATESHWARA EDUCATIONAL AND CHARITABLE TRUST (1066)`  
**Merchant ID (MID):** `14229`  
**Merchant Name:** `SVSERO`  
**Event:** MARUTHAM – National Level Inter-College Meet (`MAR-2026-*` permanent Event IDs)  
**Current Status:** **Architecture & Fail-Closed Security Complete — Pending Official IOBPAY API Specification Kit, Credentials, IP Allowlisting, and UAT**

---

## 1. Facts Verified from Bank Email Notice

Source reviewed: `Fw: IOB Pay - Action Required: update your systems with new API endpoint urls under the .bank.in domain - to Ensure Uninterrupted Services` (from `iobpay@iob.bank.in`, dated `01 Dec 2025`, zero attachments).

Official `.bank.in` endpoints (deprecated `iobnet.co.in` domains are explicitly blocked by `iobpay.config.js`):

| Purpose | Official `.bank.in` Endpoint |
| :--- | :--- |
| Token Generation | `https://netbanking.iob.bank.in/iobpay/iobpayRESTService/apitokenservice/generatenewtoken/` |
| Transaction Initiation | `https://netbanking.iob.bank.in/iobpay/apitxninit.do` |
| Transaction Status Enquiry | `https://netbanking.iob.bank.in/iobpay/iobpayRESTService/apitxnstatusservice/gettxnstatus/` |

Bank support contacts listed in notice:
- Email: `iobpay@iob.in` / `iobpay@iob.bank.in`
- Phone: `044-28889340`

> **Important Honesty Note:** The uploaded email is strictly a `.bank.in` domain-migration notice. It does **not** include the IOBPAY technical API specification (request/response schemas, HTTP methods, headers, encryption/checksum algorithm, token TTL, or status codes). No protocol fields have been invented or guessed anywhere in the codebase.

---

## 2. Exact Items to Request from IOB (`iobpay@iob.in` / `044-28889340`)

Before flipping `IOBPAY_SPEC_VERIFIED=true` or calling live bank URLs, request and confirm:

1. **API Kit / Technical Specification PDF** for all three endpoints (`generatenewtoken/`, `apitxninit.do`, `gettxnstatus/`):
   - Exact HTTP method (`POST` / `GET` / form-POST) and `Content-Type` (`application/json` vs `application/x-www-form-urlencoded`).
   - Exact request field names, casing, length limits, and mandatory/optional flags.
   - Exact response JSON / form parameter names and error codes.
2. **Token Authentication Mechanics:**
   - How credentials are sent to `generatenewtoken/` (Basic auth, headers, signed body, etc.).
   - Exact response field holding the token, header format for subsequent calls, expiry/TTL duration, and renewal policy.
3. **Encryption / Signing / Checksum Rules:**
   - Algorithm (e.g., AES-256-GCM / AES-CBC / RSA / HMAC-SHA256 / SHA-512), IV/padding rules, key encoding (hex/Base64/UTF-8), and exact field concatenation order.
4. **Credentials & Environment Split:**
   - Separate UAT/Sandbox URLs and test MID/keys vs Production credentials for MID `14229` (`SVSERO`).
   - How secrets will be delivered securely (never commit to Git or place in frontend code).
5. **Browser Return & Server Callback Contract:**
   - Whether `apitxninit.do` expects a browser form-POST, 302 redirect, or server-generated redirect URL.
   - Exact parameters posted back to `IOBPAY_RETURN_URL` and `IOBPAY_CALLBACK_URL`, including callback signature/checksum verification rule and retry schedule.
6. **Official Transaction Status Code Table:**
   - Exact mapping to `SUCCESS`, `PENDING`, `FAILED`, `CANCELLED`, and `REFUNDED` (including partial/duplicate/expired states).
7. **Network & IP Allowlisting Confirmation:**
   - Clarify the exact direction of bank IPs **`160.191.144.21`** and **`103.193.79.66`**:
     - Are they **inbound source IPs** used by IOB when posting callbacks to our backend?
     - Or are they **destination IPs** resolving `netbanking.iob.bank.in` that our hosting firewall must allow outbound?
   - Confirm whether IOB requires allowlisting **our backend's static outbound egress IP(s)** before UAT/Production traffic is accepted.
   - Confirm hosting note: on dynamic PaaS platforms (such as Render free/standard tiers), outbound IPs may change unless routed through a dedicated static egress IP add-on / NAT gateway / VPC proxy.

---

## 3. Architecture Implemented in This Repository

All IOBPAY code is modularized under `server/services/marutham/iobpay/`:

| File | Responsibility |
| :--- | :--- |
| `iobpay.config.js` | Official defaults (`MID: 14229`, `SVSERO`, `.bank.in` URLs), strict URL validation (blocks HTTP & deprecated `iobnet.co.in`), env separation, `getPublicIobPaySummary()` (non-secret). |
| `iobpay.audit.service.js` | Redacts tokens, API keys, checksum/encryption keys, passwords, card numbers, CVV, OTP, PIN, and Authorization headers before writing logs or MongoDB audits. |
| `iobpay.token.service.js` | In-memory TTL token cache (60s safety margin), single-flight stampede lock, timeout-bounded HTTPS fetch with strict TLS verification, fail-closed `setTokenProtocolFetcher(fn)` hook. |
| `iobpay.init.service.js` | Server-computed INR validation, internal order ref (`IOB-MV27-XXXX-XXXXXXXX`), fail-closed `503` until bank spec/credentials exist, `setInitProtocolAdapter(fn)` hook. |
| `iobpay.status.service.js` | Server-to-server `gettxnstatus/` verification, strict invariants (MID, orderId, bankRef, exact paise amount, `INR`, verified checksum flag), safe `PENDING` retention on timeouts/errors, `setStatusProtocolAdapter(fn)` and `setCallbackProtocolVerifier(fn)` hooks. |

Backend endpoints wired in `server/routes/marutham.route.js`:
- `POST /api/marutham/payments/iobpay/initiate` (rate-limited, fail-closed `503` until ready)
- `POST /api/marutham/payments/iobpay/verify` (rate-limited, server-to-server status check)
- `POST /api/marutham/payments/iobpay/callback` (rate-limited, rawBody captured for both JSON & form-encoded, rejects unverified payloads)
- `GET /api/marutham/payments/iobpay/return` (rate-limited, **never** trusts query flags; triggers safe server-side verification and redirects cleanly to `/marutham/receipt/<registrationId>`)
- `GET /api/marutham/admin/payments/config` (`requireAdmin`, strictly non-secret readiness summary)
- `POST /api/marutham/admin/payments/:orderId/recheck` (`requireAdmin`, auditable server-side recheck — **no blind "Mark as Paid" button**)

---

## 4. Wiring the Official Bank API Kit (When Received)

Once IOB provides the official API kit:
1. Create a small protocol adapter module (e.g. `server/services/marutham/iobpay/iobpay.adapter.js`) implementing:
   - `setTokenProtocolFetcher(...)`
   - `setInitProtocolAdapter(...)`
   - `setStatusProtocolAdapter(...)`
   - `setCallbackProtocolVerifier(...)`
2. Store real credentials strictly in server environment variables (`IOBPAY_API_KEY`, `IOBPAY_API_SECRET`, `IOBPAY_CHECKSUM_KEY`, `IOBPAY_ENCRYPTION_KEY`) — never in `client/.env` or Git.
3. Configure HTTPS `IOBPAY_RETURN_URL` and `IOBPAY_CALLBACK_URL`.
4. Set `IOBPAY_ENV=uat` and `IOBPAY_SPEC_VERIFIED=true`, register your static egress IP with IOB, and execute the full UAT checklist below before switching `IOBPAY_ENV=production`.

---

## 5. UAT Verification Checklist (Complete Before Production)

- [ ] Token generation succeeds against official UAT `.bank.in` endpoint; token cached & auto-renewed on expiry.
- [ ] Token is never logged, stored in MongoDB, or exposed to frontend network responses.
- [ ] `REGISTER NOW` creates server-side `PENDING_PAYMENT` registration and `IOB-MV27-*` order using exact server-calculated amount (`participants * 250`).
- [ ] Attempting to tamper with `amount` in browser request payload is ignored/rejected.
- [ ] Repeated clicks on `REGISTER NOW` reuse the active `PENDING` order without generating duplicate orders.
- [ ] Successful UAT payment returns via `return` + `callback`, triggers independent `gettxnstatus/` verification, marks `SUCCESS` + `CONFIRMED`, and issues ONE permanent Event ID (`MAR-2026-XXXXXX`).
- [ ] Refreshing the receipt page or replaying `callback` / `verify` keeps the exact same Event ID (idempotent).
- [ ] Reusing the same bank transaction reference on a second order is rejected (`409`).
- [ ] Failed UAT payment updates status to `FAILED` with **no** Event ID issued; retry generates a fresh order cleanly.
- [ ] User-cancelled payment updates status to `CANCELLED` with **no** Event ID issued.
- [ ] Timeout or network drop during bank check keeps status `PENDING` (never marks `FAILED` or `PAID`).
- [ ] Tampering with return URL query params (`?status=success&paid=true`) never confirms registration.
- [ ] Invalid/unsigned POST to `/payments/iobpay/callback` returns `401` and logs a redacted audit entry.
- [ ] Amount, currency, MID (`14229`), or orderId mismatch in bank status response refuses confirmation and stays `PENDING`.
- [ ] Late `FAILED`/`CANCELLED` callback cannot downgrade an already-`SUCCESS` payment.
- [ ] Receipt lookup redacts PII without matching registered mobile or email.
- [ ] Admin `GET /api/marutham/admin/payments/config` requires admin auth and exposes zero secrets.
- [ ] Admin `POST /api/marutham/admin/payments/:orderId/recheck` logs actor & history safely.
- [ ] Rate limiting returns `429` with `Retry-After` on spam bursts.
- [ ] Confirm TLS certificate validation is enabled end-to-end and no `iobnet.co.in` host appears anywhere in runtime config.

---

## 6. Production Go-Live Checklist

- [ ] Bank approves UAT sign-off and issues Production credentials for MID `14229` (`SVSERO`).
- [ ] Direction of `160.191.144.21` and `103.193.79.66` confirmed in writing by IOB; inbound/outbound allowlists configured.
- [ ] Production backend static egress IP(s) allowlisted by IOB.
- [ ] `IOBPAY_ENV=production`, `IOBPAY_SPEC_VERIFIED=true`, HTTPS return/callback URLs active on production domain.
- [ ] One real low-value production smoke test transaction completed, verified via `gettxnstatus/`, reflected in Admin panel & receipt, and reconciled in IOB merchant settlement portal.
