# Local Setup & Independent Hosting Guide

---

## 1. Prerequisites

- **Node.js LTS** (v18+ or v20+ recommended) with **npm**.
- Verify installed versions:
  ```bash
  node -v
  npm -v
  ```
- Download Node.js LTS from https://nodejs.org/ if not installed.

---

## 2. Option A — Windows One-Click Launch (`RUN.bat`)

1. Extract `MARUTHAM_PAYMENT_GATEWAY_PACKAGE.zip` to a local folder (do **not** run from inside a compressed ZIP preview).
2. Double-click **`RUN.bat`**.
3. On first launch, it automatically copies `.env.example` → `.env` (safe defaults, no secrets), installs dependencies in `backend/` and `frontend/`, launches both servers in separate windows, runs a health check, and opens `http://localhost:5175`.
4. To stop both servers, close the two opened command windows (`MARUTHAM Backend` and `MARUTHAM Frontend`).

---

## 3. Option B — Manual Run Commands (Windows / macOS / Linux / VS Code)

**Step 1 — Start Backend API:**
```bash
cd MARUTHAM_PAYMENT_GATEWAY_PACKAGE/backend
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm install
npm start                   # or: npm run dev (auto-reload)
```
Backend runs at `http://localhost:5050` (health check: `http://localhost:5050/health`).

**Step 2 — Start Frontend Form (new terminal):**
```bash
cd MARUTHAM_PAYMENT_GATEWAY_PACKAGE/frontend
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5175`.

---

## 4. Enabling the Protected Admin Preview (`/#admin`)

By default, `ADMIN_API_KEY` is blank so `/api/admin/*` fails closed (`503`). To inspect registrations, food counts (`VEG` / `NON-VEG`), CSV export, and transaction logs locally:

1. Generate a strong random key:
   ```bash
   node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
   ```
2. Set `ADMIN_API_KEY=<generated-key>` in `backend/.env` and restart the backend.
3. Open `http://localhost:5175/#admin` and paste the key when prompted (stored only in memory/session).

---

## 5. Independent Cloud Hosting Readiness

The frontend and backend deploy independently with no dependency on the main SVASC website.

### Frontend (Vercel / Netlify / Cloudflare Pages)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- SPA Rewrite: Already configured in [`../frontend/vercel.json`](../frontend/vercel.json)
- Required Public Env Var:
  - `VITE_API_URL=https://<your-backend-domain>/api` *(never put bank secrets in frontend env vars!)*

### Backend (Render / Railway / VPS / Azure App Service)
- Root Directory: `backend`
- Install Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/health`
- Required Env Vars (set in host secrets manager — **never commit `.env`**):
  - `NODE_ENV=production`
  - `PORT=<host-port>`
  - `ALLOWED_ORIGINS=https://<your-frontend-domain>`
  - `ADMIN_API_KEY=<strong-random-secret>`
  - `FEE_PER_PARTICIPANT=250` (confirm with college management)
  - `BANK_SERVICE_CHARGE=0` (confirm with bank)
  - `PAYMENT_MODE=pending_credentials` (switch to `live` only after bank adapter & UAT pass)
  - All bank credentials from `backend/.env.example`
  - `PAYMENT_RETURN_URL`, `PAYMENT_CALLBACK_URL`, `PAYMENT_WEBHOOK_URL` using HTTPS production URLs

### Database Note for Production
Local development stores records atomically in `backend/data/store.json` (git-ignored). For ephemeral cloud containers (Render/Railway) or multi-instance scaling, connect MongoDB (or PostgreSQL) following [`../backend/models/mongodb.schema.js`](../backend/models/mongodb.schema.js).

---

## 6. Troubleshooting

| Issue | Fix |
| :--- | :--- |
| `node` is not recognized | Install Node.js LTS from https://nodejs.org/ and reopen terminal / double-click `RUN.bat` again. |
| Port `5050` or `5175` already in use | Change `PORT` in `backend/.env` (and match `VITE_API_URL` in `frontend/.env`), or close the conflicting process. |
| CORS error in browser | Ensure the frontend origin (e.g., `http://localhost:5175`) is listed in `ALLOWED_ORIGINS` inside `backend/.env`, then restart the backend. |
| `/api/admin/*` returns `503` | Set `ADMIN_API_KEY` in `backend/.env` and restart the backend. |
| Need a clean reset of local test records | Stop the backend and delete `backend/data/store.json` (recreated automatically on next write). |
