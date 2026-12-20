# Marutham – Vibrance 27: Setup, Deployment & Pending Confirmations

## Architecture Overview
Integrated into the existing SVASC React + Vite + Node.js/Express + MongoDB stack without modifying unrelated pages or existing database records.

- **Public route:** `/marutham` (standalone dark-luxury mobile-first single page)
- **Receipt route:** `/marutham/receipt/:id` (printable receipt with scannable QR code containing the registration ID, e.g. `MV27-0001`)
- **Home Page popup:** `client/src/components/Marutham/MaruthamPopup.jsx` (displays `client/public/marutham/poster.jpg` ~1.5s after Home loads; session-guarded via `sessionStorage`)
- **Admin management:** `/admin` → **`MARUTHAM EVENT MANAGEMENT`** → expandable folder **`MARUTHAM – NATIONAL LEVEL INTER-COLLEGE MEET`** (reuses existing SVASC `requireAdmin` auth)
- **Single-source events JSON:** `server/data/maruthamEvents.json` (mirrored to `client/src/data/maruthamEvents.json`)
- **Editable placeholders config:** `client/src/config/maruthamConfig.js`

## Dedicated MongoDB Collections
All Marutham data is strictly isolated from existing college records:
- `marutham_registrations`
- `marutham_participants`
- `marutham_event_entries`
- `marutham_payments`
- `marutham_settings` (sequential `MV27-XXXX` counter + Mystery Celebrity Reveal settings)

## API Endpoints (`/api/marutham`)
- `GET /api/marutham/events` — public events list, fee/limit config, and safe celebrity reveal state
- `GET /api/marutham/celebrity` — public mystery reveal state (never exposes hidden identity when `isRevealed: false`)
- `POST /api/marutham/registrations` — strict server-side validation, duplicate check, recomputes `amount = uniqueParticipants × 250`, creates pending registration (`MV27-0001`) and payment order
- `POST /api/marutham/payments/webhook` — HMAC-SHA256 signature verification hook (fails closed when secret/signature is missing)
- `GET /api/marutham/receipt/:id` — receipt lookup by registration ID
- `GET /api/marutham/admin/stats` (`requireAdmin`) — summary + competition-wise counts
- `GET /api/marutham/admin/registrations` (`requireAdmin`) — search, filters (event, college, payment status, date range), pagination
- `GET /api/marutham/admin/registrations/:id` (`requireAdmin`) — full registration detail
- `GET /api/marutham/admin/export?format=csv|xls&eventId=all|<id>` (`requireAdmin`) — UTF-8 BOM CSV or Excel SpreadsheetML `.xls` workbook
- `GET / PUT /api/marutham/admin/celebrity` (`requireAdmin`) — manage celebrity reveal state (hidden by default)

## Activating the Bank Payment Gateway Later
1. Copy keys from `server/.env.example` into your Render backend environment:
   - `MARUTHAM_PAYMENT_MODE=live`
   - `MARUTHAM_GATEWAY_NAME=<bank_gateway_name>`
   - `MARUTHAM_GATEWAY_KEY_ID=<merchant_key_id>`
   - `MARUTHAM_GATEWAY_KEY_SECRET=<merchant_key_secret>`
   - `MARUTHAM_GATEWAY_WEBHOOK_SECRET=<webhook_hmac_secret>`
   - `MARUTHAM_CALLBACK_URL=https://svasc.ac.in/marutham`
2. Implement the provider SDK order-creation block inside `server/services/marutham/payment.service.js`.
3. Never expose secret keys in `client/.env` or frontend code.
4. Connect SMTP / SMS providers inside `server/services/marutham/notification.service.js`.

## Local Setup
```bash
# Backend
cd server && npm install && npm run dev
# Frontend
cd client && npm install && npm run dev
```

## Items Marked `[Confirm]` or `[TBC]` (Source Document)
Edit these in `client/src/config/maruthamConfig.js` and `server/data/maruthamEvents.json`:
1. **Event count discrepancy:** Source PDF heading says *"14 competitions"*, while Parts B and C actually list **15 events** (`Group Dance`, `Solo Dance`, `Mime`, `Singing`, `Fashion Show`, `Vegetable Carving`, `Art from Waste`, `Poster Making`, `Mehndi`, `Nail Art`, `Face Painting`, `Bridal Makeup`, `Photography`, `Short Film`, `Cooking Without Fire`). All 15 are rendered dynamically. `[Confirm]`
2. **Fee coverage:** ₹250 per unique participant covering up to 3 events. `[Confirm]`
3. **Singing team size:** assumed `Solo`. `[Confirm]`
4. **Photography team size:** assumed `Solo`. `[Confirm]`
5. **Fashion Show team size:** team event, exact size TBC. `[Confirm]`
6. **Short Film team size:** team event, exact size TBC. `[Confirm]`
7. **Registration deadline:** not provided in source PDF. `[Confirm]`
8. **Map link to venue:** `[Map link to be confirmed]`
9. **Prize amounts:** not provided in source PDF. `[Confirm]`
10. **Payment gateway name & bank credentials:** pending from bank. `[Confirm]`
11. **Official brochure PDF:** not provided in source PDF. `[Confirm]`

## Generated Photo Status
- **13 original Tamil Nadu college cultural-event photographs generated & saved** in `client/public/marutham/events/`: `group-dance.jpg`, `solo-dance.jpg`, `mime.jpg`, `singing.jpg`, `fashion-show.jpg`, `art-from-waste.jpg`, `poster-making.jpg`, `mehndi.jpg`, `nail-art.jpg` *(minor brush-tip placement note — review before print)*, `face-painting.jpg`, `bridal-makeup.jpg`, `photography.jpg`, `short-film.jpg`.
- **2 event photographs pending quota reset** (image generation model returned `429 RESOURCE_EXHAUSTED` during generation):
  - `client/public/marutham/events/vegetable-carving.jpg`
  - `client/public/marutham/events/cooking-without-fire.jpg`
  Both cards render a clean dark-gold fallback frame until those files are dropped into place (no code change needed).
- **Official Home Page popup poster:** `client/public/marutham/poster.jpg` (exact untouched upload).
