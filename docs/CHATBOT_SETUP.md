# SVASC AI Assistant & RAG Chatbot — Setup & Operations Guide

The SVASC AI Assistant serves prospective students, parents, and visitors across **Shree Venkateshwara Arts and Science (Co-Education) College (SVASC)** using a Retrieval-Augmented Generation (RAG) knowledge base grounded strictly in verified SVASC pages and database records.

---

## Architecture Overview

1. **Frontend Floating Widget (`client/src/components/Chatbot/`)**
   - Mounted across all public SVASC routes via `client/src/App.jsx` (`ChatbotWidget`), hidden cleanly on `/admin`.
   - First-time welcome modal captures validated Indian `+91` 10-digit mobile number with explicit consent OR `Skip for now`, persisted per session (`sessionStorage` + MongoDB `ChatSession`).
   - Quick actions: **Direct Admission** (5-step guided flow inside chat generating `SVASC-XXXXXX` Reference ID on DB confirmation), **Courses & Departments**, and **Library & Facilities**.
   - Multilingual support: English, Tamil (`தமிழ்`), and Tanglish.

2. **RAG Knowledge Base & Indexer (`server/services/knowledge/`)**
   - `crawler.service.js` extracts verified SVASC website pages, programme details (`UG`, `PG`, `Ph.D`), faculty directories, bus routes, library stats, hostel/lab/LMS/cafeteria info, IQAC records, leadership messages, and live MongoDB CMS collections (and optional `SITE_BASE_URL` crawl).
   - `rag.service.js` hashes each chunk (`SHA-256`) to skip unchanged content, generates vector embeddings via Gemini `gemini-embedding-001` when `GEMINI_API_KEY` is configured, and performs **Hybrid Retrieval** (Vector Cosine Similarity + BM25 Lexical + Tamil/Tanglish domain normalization).
   - **Data Hygiene**: Any legacy external-group acronyms are automatically normalized to SVASC; chatbot branding, prompts, and KB strictly represent **Shree Venkateshwara Arts and Science (Co-Education) College (SVASC)**.

3. **Free-Tier AI Provider Abstraction (`server/services/ai/`)**
   - **Primary**: Google Gemini Developer API (`GEMINI_MODEL`, default `gemini-2.5-flash`).
   - **Backup**: Groq (`GROQ_MODEL`, default `llama-3.3-70b-versatile`) with automatic failover on HTTP `429`, `5xx`, or request timeout (`AI_REQUEST_TIMEOUT_MS`).
   - **Offline / Unconfigured Safety**: If neither API key is set or both quotas exhaust, `composeGroundedFallbackReply` returns verified excerpts directly from `CollegeKnowledgeBase` without ever inventing fees, seats, or cutoffs. No auto-upgrade to paid billing occurs.
   - **Privacy**: Mobile numbers and personal identifiers are NEVER included in prompts sent to Gemini or Groq.

4. **Admin Portal Integration (`/admin`)**
   - **Admin Auth**: `/api/admin/auth/login` verifies `ADMIN_PASSWORD` and issues a signed HMAC-SHA256 Bearer token verified by `requireAdmin` across all `/api/admin/*` and admissions management endpoints.
   - **Admissions Tab**: Supports `Enquiry ID` (`SVASC-XXXXXX`), `Chatbot` vs `Website` source badge, extended statuses (`New`, `Contacted`, `Follow-up`, `Admitted`, `Converted`, `Closed`, `Archived`), filters, and formula-safe **CSV Export**.
   - **Chatbot & Knowledge Tab**: Displays live active chunk counts, last index timestamp, AI provider/model controls, usage/cache/error counters, and manual **Re-index Knowledge Base** trigger.

---

## Environment Configuration

1. Copy `server/.env.example` to `server/.env` and set:
   - `MONGO_URI`
   - `ADMIN_PASSWORD` and `ADMIN_JWT_SECRET`
   - `GEMINI_API_KEY` (from Google AI Studio — free tier key)
   - `GROQ_API_KEY` (from Groq Console — free tier key)
2. Copy `client/.env.example` to `client/.env` and verify `VITE_API_URL` / `VITE_BASE_URL`.

---

## Manual Re-Indexing

- **From Admin Dashboard**: Log into `/admin` -> **Chatbot & Knowledge** -> click **Re-index Knowledge Base**.
- **From CLI**:
  ```bash
  node server/scripts/reindex-knowledge.js
  # Dry run without MongoDB connection:
  node server/scripts/reindex-knowledge.js --dry-run
  ```

---

## Optional MongoDB Atlas Vector Search Index

If deploying on MongoDB Atlas and indexing with `GEMINI_API_KEY` (`gemini-embedding-001`, 768 dimensions), you can optionally create a Vector Search index named `svasc_kb_vector_index` on collection `college_knowledge_base`:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "status"
    }
  ]
}
```
(Even without an Atlas Vector Search index, `rag.service.js` performs hybrid vector cosine + BM25 lexical scoring transparently in application memory.)
