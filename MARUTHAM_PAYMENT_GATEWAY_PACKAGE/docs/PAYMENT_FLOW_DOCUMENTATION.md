# Payment Flow & State Machine Documentation

This document describes the complete lifecycle of a student registration and payment order inside the standalone MARUTHAM package.

---

## 1. End-to-End Sequence

```mermaid
sequenceDiagram
    actor Student
    participant UI as Standalone Frontend (5175)
    participant API as Standalone Backend (5050)
    participant Bank as Bank Payment Gateway (Pending)

    Student->>UI: Fill details, select 1-3 events, select VEG/NON-VEG
    Student->>UI: Click "Register Now"
    UI->>API: POST /api/registrations (+ X-Idempotency-Key)
    API->>API: Validate fields, strict <=3 events, cross-request check, server fee
    API-->>UI: 201 Created { registrationId: MV27-0001, eventId: null, status: PENDING_PAYMENT }

    Student->>UI: Click "Pay Now"
    UI->>API: POST /api/payments/orders { registrationId }
    API->>API: Reuse active PENDING order or build new server-priced order
    Note over API,Bank: When live credentials are wired in paymentGateway.service.js,<br/>backend requests hosted checkoutUrl from the bank API.
    API-->>UI: 201 Created { orderId, status: PENDING, checkoutUrl }

    alt Live Gateway Active (checkoutUrl returned)
        UI->>Bank: Redirect student to bank-hosted checkout
        Bank-->>UI: Browser redirect back to returnUrl
        UI->>API: POST /api/payments/callback { orderId }
        API->>Bank: verifyWithBankServer({ orderId })
        Note over API: Browser redirect NEVER marks payment SUCCESS directly.
        Bank->>API: POST /api/payments/webhook (HMAC-SHA256 signed raw JSON)
        API->>API: Verify signature, ref, exact amount, unique txnId, idempotency
        API->>API: Assign permanent Event ID (MAR-2026-000001) ONLY on SUCCESS
        API-->>Bank: 200 OK
    else Pending Bank Credentials (Current Package Mode)
        UI-->>Student: Displays honest PENDING status + order payload (no fake paid state)
    end
```

---

## 2. Payment Status Transitions

| Status | Trigger | `registrationStatus` | `eventId` Assigned? |
| :--- | :--- | :--- | :--- |
| `NOT_INITIATED` | `POST /api/registrations` saved | `PENDING_PAYMENT` | **No** (`null`) |
| `PENDING` | `POST /api/payments/orders` created | `PENDING_PAYMENT` | **No** (`null`) |
| `SUCCESS` | Trusted signed webhook (`SUCCESS` / `PAID` / `CAPTURED`) | `CONFIRMED` | **Yes** (`MAR-2026-XXXXXX`) |
| `FAILED` | Trusted signed webhook (`FAILED`) | `FAILED` | **No** (`null`) |
| `CANCELLED` | Trusted signed webhook (`CANCELLED`) | `CANCELLED` | **No** (`null`) |
| `REFUNDED` | Trusted signed webhook (`REFUNDED`) | `CANCELLED` (or update per college refund policy) | Preserved in audit trail if previously issued |

---

## 3. Built-In Financial Safety Controls

1. **No Client-Side Trust:** Amounts sent from the browser are ignored. `amount`, `serviceCharge`, and `totalPayable` are calculated solely on the server.
2. **Idempotent Order Creation:** Repeated clicks on **Pay Now** return the existing active `PENDING` order instead of generating multiple payable orders.
3. **Strict Raw-Body Signature Verification:** HMAC-SHA256 runs against `req.rawBody` bytes preserved before JSON parsing, compared via `crypto.timingSafeEqual`.
4. **Amount & Reference Matching:** Webhooks whose `amount` differs from `order.totalPayable` or whose `registrationId` mismatches the order are rejected (`400`) and recorded in `transactions`.
5. **Transaction Uniqueness:** Reusing an already-assigned `transactionId` on a second order is rejected (`409`).
6. **Duplicate Callback Idempotency:** Repeated `SUCCESS` webhooks return `200` with `idempotent: true` and keep the original `eventId`.
7. **Downgrade Protection:** Once an order reaches verified `SUCCESS`, late `FAILED` or `CANCELLED` webhooks are safely ignored (`200` with `ignored: true`) and logged.
8. **Append-Only Audit Trail:** Every creation, cap block, duplicate block, mismatch rejection, status change, and Event ID issuance is appended to `transactions` (viewable via protected `GET /api/admin/transactions`).
