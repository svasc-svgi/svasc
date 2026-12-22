# MARUTHAM – Vibrance 27 | Standalone Registration & Bank Payment Gateway Package

**Organiser:** Shree Venkateshwara Arts and Science (Co-Education) College, Othakuthirai, Gobichettipalayam, Erode – 638455  
**Event Date:** 29 January 2027 (Reporting Time: 9:00 AM)

This is a **completely independent, standalone source-code package** extracted from the main SVASC website specifically for **bank payment gateway integration review, UAT testing, and independent deployment**. It does not require access to the main college website repository, database, or private credentials.

---

## Important Security Notice

A static HTML file or browser-only JavaScript **cannot** securely perform payment verification, protect merchant secrets, or issue trustworthy paid confirmations. This package includes both:
- **`frontend/`** — React 19 + Vite 7 registration form & payment status UI (public configuration only, **zero secrets**).
- **`backend/`** — Express 5 API server handling validation, authoritative server-side fee calculation, idempotency, HMAC-SHA256 webhook signature verification, Event ID generation (`MAR-2026-000001`), transaction audit logs, and protected admin exports.

Until the bank supplies official credentials and API documentation, `PAYMENT_MODE` stays `pending_credentials` — **no fake or simulated payment success is enabled**.

---

## Quick Start (Windows — One-Click Launcher)

Double-click **[`RUN.bat`](./RUN.bat)**.

`RUN.bat` automatically:
1. Checks that Node.js and npm are installed.
2. Creates `backend/.env` and `frontend/.env` from their `.env.example` templates if missing (no secrets fabricated).
3. Installs missing `node_modules` in `backend/` and `frontend/`.
4. Starts the Backend API (`http://localhost:5050`) and Frontend (`http://localhost:5175`) in separate windows.
5. Runs a health check and opens `http://localhost:5175` in your default browser.

---

## Manual Run Commands (VS Code / Any OS)

**Terminal 1 — Backend API (`http://localhost:5050`):**
```bash
cd backend
cp .env.example .env    # On Windows CMD: copy .env.example .env
npm install
npm run dev             # or: npm start
```

**Terminal 2 — Frontend Form (`http://localhost:5175`):**
```bash
cd frontend
cp .env.example .env    # On Windows CMD: copy .env.example .env
npm install
npm run dev
```

To open the protected **Admin Registration Preview**, set a strong random `ADMIN_API_KEY` in `backend/.env`, restart the backend, and visit `http://localhost:5175/#admin`.

---

## Key Features Implemented

- **Strict Maximum 3 Events Rule (Frontend + Backend + Cross-Request):**
  - Live selected count badge (`X / 3 Events Selected`).
  - Attempting to select a 4th event displays the exact message:
    > *"You can register for a maximum of 3 events only. Please remove one selected event to choose another."*
  - Backend enforces the same ceiling across single requests, duplicate event IDs, and repeat submissions by the same student (`email`, `mobile`, or `collegeName + collegeIdNumber`).
- **Required Food Preference:** `VEG` / `NON-VEG` selector stored on the backend and included in the summary, admin preview, and CSV export.
- **Two-Step Flow:** `Register Now` saves a `PENDING_PAYMENT` registration (internal ref `MV27-XXXX`, `eventId: null`); `Pay Now` creates a server-priced payment order (`ORD-MV27-XXXX-...`) in `PENDING` state ready for the bank gateway redirect/checkout adapter.
- **Permanent Event ID Only After Verified Payment:** `MAR-2026-000001` is generated strictly after trusted server-side HMAC-SHA256 webhook verification (never from frontend click or browser redirect).
- **SVASC Official Visual Theme:** Matches the college website (Navy `#0b1c2d` / `#003366`, Gold `#f5b400` / `#ffc70b`, Poppins/Inter typography), fully responsive on mobile, tablet, and desktop.
- **Ready for Independent Hosting:** Includes `frontend/vercel.json`, `.env.example` templates, and MongoDB reference schema (`backend/models/mongodb.schema.js`).

---

## Folder Structure

```text
MARUTHAM_PAYMENT_GATEWAY_PACKAGE/
├── RUN.bat                       # Windows one-click launcher
├── README.md                     # This file
├── .env.example                  # Master environment overview
├── .gitignore                    # Ignores node_modules, dist, .env, runtime store
├── frontend/                     # React 19 + Vite 7 standalone UI
│   ├── public/                   # Official SVASC logo & Marutham poster
│   ├── src/
│   │   ├── components/           # Header, Footer, EventSelector, FoodPreference, Summary, PaymentStatusView
│   │   ├── config/               # Editable fest/fee/validation config
│   │   ├── data/                 # maruthamEvents.json (single source of truth)
│   │   ├── pages/                # RegistrationPage & protected AdminPreviewPage
│   │   ├── payment/              # Gateway config, statuses & payment service
│   │   ├── services/             # API client (uses VITE_API_URL)
│   │   ├── styles/               # Scoped SVASC navy/gold responsive CSS
│   │   └── validation/           # Client-side field & event-cap validation
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── backend/                      # Express 5 standalone API & payment adapter
│   ├── config/env.js             # Env loader (hard-caps max events <= 3)
│   ├── controllers/              # registration, payment, admin controllers
│   ├── data/maruthamEvents.json  # Event catalog mirror for server verification
│   ├── middleware/               # adminAuth (fail-closed), rateLimit, errorHandler
│   ├── models/                   # Atomic JSON store + MongoDB reference schema
│   ├── routes/api.routes.js      # Clean REST routes under /api
│   ├── services/                 # paymentGateway, eventId, transactionLog
│   ├── .env.example
│   ├── server.js                 # Express 5 entrypoint with rawBody capture
│   └── package.json
└── docs/                         # Bank handover documentation
    ├── README.md
    ├── BANK_PAYMENT_GATEWAY_INTEGRATION.md
    ├── API_DOCUMENTATION.md
    ├── LOCAL_SETUP_GUIDE.md
    ├── PAYMENT_FLOW_DOCUMENTATION.md
    └── TESTING_REPORT.md
```

---

## Documentation for the Bank & College Team

- **[`docs/README.md`](./docs/README.md)** — Documentation index
- **[`docs/BANK_PAYMENT_GATEWAY_INTEGRATION.md`](./docs/BANK_PAYMENT_GATEWAY_INTEGRATION.md)** — Complete bank handover guide (pending credentials, exact integration hooks, HMAC verification, security checklist)
- **[`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md)** — Full REST API contract with request/response JSON and error codes
- **[`docs/PAYMENT_FLOW_DOCUMENTATION.md`](./docs/PAYMENT_FLOW_DOCUMENTATION.md)** — End-to-end payment state machine, idempotency, and Event ID lifecycle
- **[`docs/LOCAL_SETUP_GUIDE.md`](./docs/LOCAL_SETUP_GUIDE.md)** — Local run instructions & independent hosting guide
- **[`docs/TESTING_REPORT.md`](./docs/TESTING_REPORT.md)** — Automated API, build, responsive UI test results & pending live bank tests

All source code is unminified and directly editable in VS Code.
