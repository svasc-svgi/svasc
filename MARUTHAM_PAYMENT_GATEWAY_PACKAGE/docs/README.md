# Documentation Index — MARUTHAM Standalone Payment Gateway Package

This folder contains the complete technical handover documentation for the **bank payment gateway integration team** and the **SVASC college IT team**.

| Document | Purpose |
| :--- | :--- |
| **[`BANK_PAYMENT_GATEWAY_INTEGRATION.md`](./BANK_PAYMENT_GATEWAY_INTEGRATION.md)** | Primary handover guide covering all 17 integration topics: architecture, pending bank credentials, exact adapter hooks, webhook HMAC-SHA256 verification, security checklist, test vs production env vars, and known discrepancies. |
| **[`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)** | Complete REST API specification for `/health` and all `/api/*` endpoints with sample JSON requests, responses, headers, and error codes. |
| **[`PAYMENT_FLOW_DOCUMENTATION.md`](./PAYMENT_FLOW_DOCUMENTATION.md)** | End-to-end payment state machine (`NOT_INITIATED` → `PENDING` → `SUCCESS`/`FAILED`/`CANCELLED`/`REFUNDED`), idempotency, Event ID lifecycle, and anti-fraud controls. |
| **[`LOCAL_SETUP_GUIDE.md`](./LOCAL_SETUP_GUIDE.md)** | Windows `RUN.bat` launcher guide, manual Node/npm commands, admin key setup, and independent cloud hosting (Vercel + Render/Railway/VPS). |
| **[`TESTING_REPORT.md`](./TESTING_REPORT.md)** | Verification results for backend API rules, security checks, frontend build, responsive UI checks, and list of pending live bank gateway tests. |

> **Important:** No bank provider, merchant ID, API endpoint, or live charge is assumed or fabricated in this package. All live gateway fields remain empty placeholders until officially supplied by the bank.
