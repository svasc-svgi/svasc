# Marutham – Vibrance 27: Setup, Deployment & Pending Confirmations

## Architecture Overview
Integrated natively into the existing SVASC React + Vite + Node.js/Express + MongoDB stack using SVASC's Navy (`#0b1c2d` / `#003366`), Gold (`#f5b400` / `#ffc70b`), and White/Slate design system.

- **Home Page popup:** `client/src/components/Marutham/MaruthamPopup.jsx` — image-only official poster (`client/public/marutham/poster.jpg`, no `REGISTER NOW` button), clickable to `/marutham`, session-guarded via `sessionStorage`.
- **Event landing page:** `/marutham` (wrapped in `UserLayout` with native SVASC `Navbar` and `Footer`, plus persistent animated sticky `REGISTER NOW` CTA linking to `/marutham/register`).
- **Dedicated registration page:** `/marutham/register` (4-step form, supports `?event=<eventId>` pre-selection, `Year of Study`, idempotency key, honest `PENDING PAYMENT` save).
- **Receipt & confirmation page:** `/marutham/receipt/:id` (accepts `MV27-XXXX` or `MAR-2026-XXXXXX`; owner-verified full details via registered mobile/email; animated checkmark + SVASC logo reveal + permanent Event ID + QR code shown **only** after verified `SUCCESS` payment).
- **Admin management:** `/admin` → **`MARUTHAM EVENT MANAGEMENT`** → expandable folder **`MARUTHAM – NATIONAL LEVEL INTER-COLLEGE MEET`** (reuses existing `requireAdmin` auth).

## Dedicated MongoDB Collections
Strictly isolated from existing SVASC data:
- `marutham_registrations` (unique `registrationId`, sparse unique `eventId`, sparse unique `idempotencyKey`, `registrationStatus`, `paymentStatus`, `duplicateAttemptCount`)
- `marutham_participants`
- `marutham_event_entries`
- `marutham_payments` (sparse unique `transactionId`, unique `orderId`, `webhookVerified`, `verificationMethod`)
- `marutham_counters` (atomic sequence counter for `MV27-XXXX` and `MAR-2026-XXXXXX`)
- `marutham_audit_logs` (immutable status/payment/Event ID/duplicate attempt audit log)
- `marutham_settings` (Mystery Celebrity Reveal configuration)

## Payment Workflow & Statuses
- **Payment Statuses:** `NOT_INITIATED`, `PENDING`, `SUCCESS`, `FAILED`, `CANCELLED`, `REFUNDED`
- **Registration Statuses:** `PENDING_PAYMENT`, `CONFIRMED`, `FAILED`, `CANCELLED`
- Default gateway mode is `MARUTHAM_PAYMENT_MODE=pending_credentials` (no simulated paid transactions, no fake Event IDs, no payment-free confirmation).
- Add bank credentials to Render `server/.env` using `server/.env.example`:
  - `MARUTHAM_PAYMENT_MODE=live`
  - `MARUTHAM_GATEWAY_NAME=<provider>`
  - `MARUTHAM_GATEWAY_KEY_ID=<key>`
  - `MARUTHAM_GATEWAY_KEY_SECRET=<secret>`
  - `MARUTHAM_GATEWAY_WEBHOOK_SECRET=<webhook-secret>`
  - `MARUTHAM_EVENT_ID_PREFIX=MAR-2026`
  - `MARUTHAM_CALLBACK_URL=https://svasc.ac.in/marutham/receipt`
- Permanent unique Event ID (`MAR-2026-000001`) is generated atomically on the backend **only** after HMAC-SHA256 webhook verification succeeds (`{ registrationId, eventId: { $exists: false } }`).

## Pending `[Confirm]` / `[TBC]` Checklist
1. **Event count discrepancy:** Source PDF says *"14 competitions"*, while Parts B & C list **15 events**. All 15 are rendered dynamically from `maruthamEvents.json`.
2. **Fee coverage:** ₹250 per unique participant covering up to 3 events `[Confirm]`.
3. **Singing & Photography team size:** Currently assumed Solo `[Confirm]`.
4. **Fashion Show & Short Film team size:** Marked `TBC [Confirm]`.
5. **Registration deadline** `[Confirm]`.
6. **Venue map link** `[Map link to be confirmed]`.
7. **Prize amounts** `[Confirm]`.
8. **Payment gateway credentials & email/SMS provider keys** `[Pending bank credentials]`.
9. **Official brochure PDF** `[Confirm]`.
10. **Pending event photos:** `vegetable-carving.jpg` and `cooking-without-fire.jpg` in `client/public/marutham/events/` (currently showing clean SVASC navy-gold fallback frames).
