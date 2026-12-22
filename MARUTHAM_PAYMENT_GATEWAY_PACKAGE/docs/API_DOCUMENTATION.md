# REST API Documentation — MARUTHAM Standalone Backend

**Default Local Base URL:** `http://localhost:5050`  
**Content-Type:** `application/json` (except CSV export: `text/csv; charset=utf-8`)

---

## 1. Health Check

### `GET /health`
Returns server liveness and current payment gateway mode.

**Response `200 OK`:**
```json
{
  "success": true,
  "service": "marutham-payment-gateway-backend",
  "paymentMode": "pending_credentials",
  "timestamp": "2026-12-22T08:00:00.000Z"
}
```

---

## 2. Public Configuration & Event Catalog

### `GET /api/config`
Returns editable fest metadata, fee configuration, max-event limit, food options, and all competitions from `backend/data/maruthamEvents.json`.

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "festName": "Marutham – Vibrance 27",
    "organizer": "Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobi – 638455",
    "eventDate": "29 January 2027",
    "reportingTime": "9:00 AM",
    "feePerParticipant": 250,
    "bankServiceCharge": 0,
    "currency": "INR",
    "maxEventsPerStudent": 3,
    "foodOptions": ["VEG", "NON-VEG"],
    "paymentMode": "pending_credentials",
    "events": [ { "id": "...", "name": "...", "category": "..." } ]
  }
}
```

---

## 3. Registration Endpoints

### `POST /api/registrations`
Validates and saves a pending registration (`PENDING_PAYMENT`, `paymentStatus: NOT_INITIATED`, `eventId: null`). Authoritatively computes `amount`, `serviceCharge`, and `totalPayable` server-side. Rate limited to 30 requests/min per IP.

**Optional Header:** `X-Idempotency-Key: <unique-uuid>`

**Request Body:**
```json
{
  "fullName": "Arun Kumar",
  "collegeName": "Example Arts and Science College",
  "department": "B.Sc Computer Science",
  "yearOfStudy": "III Year UG",
  "collegeIdNumber": "23CS1042",
  "mobile": "9876543210",
  "email": "arun.kumar@example.edu",
  "foodPreference": "VEG",
  "selectedEventIds": ["solo-dance", "singing", "photography"],
  "teamDetails": {},
  "acceptedRules": true
}
```

**Success `201 Created` (`200 OK` on idempotent replay):**
```json
{
  "success": true,
  "idempotentReplay": false,
  "message": "Registration details saved. Click Pay Now to create the bank payment order.",
  "data": {
    "registrationId": "MV27-0001",
    "eventId": null,
    "foodPreference": "VEG",
    "selectedEvents": [ ... ],
    "eventCount": 3,
    "amount": 250,
    "serviceCharge": 0,
    "totalPayable": 250,
    "currency": "INR",
    "registrationStatus": "PENDING_PAYMENT",
    "paymentStatus": "NOT_INITIATED",
    "orderId": "",
    "transactionId": ""
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing/invalid field, invalid mobile/email, missing/invalid `foodPreference`, 0 events, duplicate event IDs, unknown event ID, or `> 3` events (returns exact message: `"You can register for a maximum of 3 events only. Please remove one selected event to choose another."`).
- `409 Conflict` — Same student (`email`, `mobile`, or `collegeName + collegeIdNumber`) already has an active registration overlapping one or more requested events.
- `429 Too Many Requests` — Rate limit exceeded.

---

### `GET /api/registrations/:ref`
Fetches registration details and associated orders by `registrationId` (`MV27-0001`) or permanent `eventId` (`MAR-2026-000001`).

- Without `?contact=<mobile-or-email>`: returns masked PII (`mobile`, `email`, `collegeIdNumber`).
- With matching `?contact=<mobile-or-email>`: returns full record (`verified: true`).
- With non-matching `?contact=...`: returns `403 Forbidden`.
- Missing reference: `404 Not Found`.

---

## 4. Payment Gateway Endpoints

### `POST /api/payments/orders`
Triggered when the student clicks **Pay Now**. Reuses any existing active `PENDING` order or matching `X-Idempotency-Key` to prevent double charging. Rate limited to 30 requests/min per IP.

**Optional Header:** `X-Idempotency-Key: <unique-uuid>`

**Request Body:**
```json
{
  "registrationId": "MV27-0001"
}
```

**Response `201 Created` (`200 OK` on idempotent replay):**
```json
{
  "success": true,
  "idempotentReplay": false,
  "message": "Payment order created in PENDING state. Live bank checkout is awaiting bank credentials.",
  "data": {
    "order": {
      "orderId": "ORD-MV27-0001-A1B2C3D4",
      "registrationId": "MV27-0001",
      "amount": 250,
      "serviceCharge": 0,
      "totalPayable": 250,
      "currency": "INR",
      "status": "PENDING",
      "gatewayMode": "pending_credentials",
      "checkoutUrl": null,
      "returnUrl": "http://localhost:5175/payment/return",
      "callbackUrl": "http://localhost:5050/api/payments/callback",
      "webhookUrl": "http://localhost:5050/api/payments/webhook"
    },
    "registrationId": "MV27-0001",
    "registrationStatus": "PENDING_PAYMENT",
    "paymentStatus": "PENDING"
  }
}
```

**Errors:** `400` missing `registrationId`, `404` registration not found, `409` registration already paid & confirmed.

---

### `POST /api/payments/callback` & `GET /api/payments/callback`
Untrusted browser redirect landing after checkout. **Never** marks a payment `SUCCESS` from redirect parameters; triggers `verifyWithBankServer({ orderId })` hook and returns current persisted state.

- Body/query: `orderId` (required).
- Errors: `400` missing `orderId`, `404` order not found.

---

### `POST /api/payments/webhook`
Trusted server-to-server bank notification endpoint.

**Required Header:** `X-Gateway-Signature: <hex HMAC-SHA256 of raw request body using BANK_WEBHOOK_SECRET>`  
*(Also checks `X-Bank-Signature` and `X-Razorpay-Signature`.)*

**Request Body:**
```json
{
  "orderId": "ORD-MV27-0001-A1B2C3D4",
  "registrationId": "MV27-0001",
  "amount": 250,
  "status": "SUCCESS",
  "transactionId": "TXN987654321",
  "gatewayReferenceId": "PGREF112233"
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "idempotent": false,
  "ignored": false,
  "data": {
    "eventId": "MAR-2026-000001",
    "paymentStatus": "SUCCESS",
    "registrationStatus": "CONFIRMED"
  }
}
```

**Errors:**
- `401 Unauthorized` — Missing webhook secret, missing signature header, or invalid HMAC signature.
- `400 Bad Request` — Invalid payload/status, `registrationId` mismatch, or `amount` mismatch.
- `404 Not Found` — Order or registration not found.
- `409 Conflict` — `transactionId` already used on a different order.

---

### `GET /api/payments/status/:ref`
Returns payment status summary for an `orderId`, `registrationId`, or permanent `eventId`.

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "orderId": "ORD-MV27-0001-A1B2C3D4",
    "registrationId": "MV27-0001",
    "eventId": "MAR-2026-000001",
    "amount": 250,
    "currency": "INR",
    "paymentStatus": "SUCCESS",
    "registrationStatus": "CONFIRMED",
    "gatewayMode": "pending_credentials",
    "transactionId": "TXN987654321",
    "verified": true
  }
}
```

---

## 5. Protected Admin Endpoints

All `/api/admin/*` routes require header:
`X-Admin-Key: <ADMIN_API_KEY from backend/.env>`

**Auth Failure Responses:**
- `503 Service Unavailable` — `ADMIN_API_KEY` is not set on the backend server.
- `401 Unauthorized` — `X-Admin-Key` header is missing.
- `403 Forbidden` — Provided key does not match `ADMIN_API_KEY`.

### `GET /api/admin/registrations`
Optional query filters: `search`, `eventId`, `foodPreference` (`VEG` | `NON-VEG` | `all`), `paymentStatus`, `registrationStatus`.  
Returns `{ success, stats: { total, confirmed, paid, pending, failed, cancelled, vegCount, nonVegCount }, totalFiltered, data: [...] }`.

### `GET /api/admin/registrations/export`
Downloads UTF-8 CSV (`marutham-standalone-registrations.csv`) including `Event ID`, `Registration ID`, student details, `Food Preference`, `Selected Events`, fee breakdown, payment/confirmation status, `Order ID`, `Transaction Ref`, and timestamps.

### `GET /api/admin/transactions`
Returns append-only audit & transaction log entries (`{ success, total, data: [...] }`).
