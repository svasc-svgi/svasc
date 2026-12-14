# SVASC Official Website – SEO Migration, Search Console & Local SEO Action Guide

**Target Official Domain:** `https://svasc.ac.in/`  
**Legacy Indexed Domain Found:** `https://svasc.org/` (WordPress on Hostinger `hcdn`, currently indexed in Google Search)  
**Secondary Host Observation:** As of audit, `https://svasc.ac.in/` returns Vercel `308 Permanent Redirect` → `https://www.svasc.ac.in/`.

---

## 1. Critical Hosting Action (Fix Apex vs. WWW Conflict First)

Before submitting `https://svasc.ac.in/` in Google Search Console:

1. Open the **Vercel Project Dashboard** → **Settings** → **Domains**.
2. Set **`svasc.ac.in`** as the **Primary Production Domain**.
3. Set **`www.svasc.ac.in`** to **`308 / 301 Redirect` → `https://svasc.ac.in`** (instead of `svasc.ac.in` redirecting to `www`).
4. Verify after deployment:
   - `curl -I https://svasc.ac.in/` returns **`200 OK`** (not `308`)
   - `curl -I https://svasc.ac.in/robots.txt` returns **`200 OK` (`text/plain`)**
   - `curl -I https://svasc.ac.in/sitemap.xml` returns **`200 OK` (`application/xml`)**

> **Why this matters:** Canonical tags, Open Graph tags, JSON-LD URLs, and `sitemap.xml` all use `https://svasc.ac.in/`. If Vercel redirects `svasc.ac.in` to `www.svasc.ac.in`, Google sees a conflicting canonical loop and delays indexing.

---

## 2. Google Search Console (GSC) Verification & Indexing Steps

Requires access to `svasc.ac.in` DNS / Search Console account:

1. Go to [Google Search Console](https://search.google.com/search-console) → **Add Property** → choose **Domain** (`svasc.ac.in`).
2. Copy the **TXT verification record** (`google-site-verification=...`) and add it to DNS records for `svasc.ac.in`.
   - Alternatively, use the **URL Prefix** method for `https://svasc.ac.in/` (DNS TXT covers both apex and subdomains cleanly).
3. Click **Verify**.
4. Open **Indexing → Sitemaps** → submit:
   `https://svasc.ac.in/sitemap.xml`
5. Use **URL Inspection → Test Live URL → Request Indexing** for priority URLs:
   - `https://svasc.ac.in/`
   - `https://svasc.ac.in/about`
   - `https://svasc.ac.in/programms`
   - `https://svasc.ac.in/admission`
   - `https://svasc.ac.in/placement`
   - `https://svasc.ac.in/vision-mission`
   - `https://svasc.ac.in/library`
   - `https://svasc.ac.in/events`

---

## 3. Legacy Website (`svasc.org`) → New Website (`svasc.ac.in`) 301 Migration Plan

Audit confirmed `https://svasc.org/` is an active Hostinger WordPress site indexed in Google (`"Home - SVASC"`, 404 on `/sitemap.xml` & `/wp-sitemap.xml`, blank `robots.txt`).

**Do not delete DNS or drop `svasc.org` prematurely.** If SVASC management owns `svasc.org`:

1. Keep `https://svasc.org/` active with HTTPS valid.
2. Add the 301 rules from [`docs/svasc-org-301-redirects.htaccess`](./svasc-org-301-redirects.htaccess) to `.htaccess` on `svasc.org` (or import them via the WordPress Redirection plugin).
   - Every department page on `svasc.org` redirects permanently (`301`) to its exact matching `/program/...` page on `https://svasc.ac.in/`.
   - Institutional, placement, committee, and facility pages map directly to their new counterparts (`/` → `/`, `/about-the-institution/` → `/about`, `/contact-us/` → `/admission`, etc.).
3. In Google Search Console under the **`svasc.org` property** → **Settings → Change of Address** → select **`https://svasc.ac.in/`** and complete Google's migration validation.
4. Keep redirects live for at least **12–24 months**.

> If `svasc.org` is managed by an external agency/vendor, forward [`docs/svasc-org-301-redirects.htaccess`](./svasc-org-301-redirects.htaccess) and these instructions to the agency/domain administrator.

---

## 4. Google Business Profile (Local SEO – Erode & Gobichettipalayam)

Verify or update the existing **Shree Venkateshwara Arts and Science College** listing at [Google Business Profile](https://business.google.com/) (never create duplicate listings):

- **Business Name:** `Shree Venkateshwara Arts and Science College` (or `(Co-Education) College` matching signboards)
- **Website URL:** Update from `svasc.org` to **`https://svasc.ac.in/`**
- **Primary Category:** `College` / `University department` / `Educational institution`
- **Additional Categories:** `Higher secondary / Degree college` (`Private college`, `Arts college`, `Science college` as available in GBP)
- **Exact NAP Address:** `Othakuthirai, Gobichettipalayam, Erode District, Tamil Nadu 638455, India`
- **Phone Numbers:** `+91 91508 68666`, `+91 98650 66242`
- **Email:** `principal@svasc.org`
- **Photos:** Upload genuine high-resolution campus exterior, library, laboratory, classroom, and auditorium photos.

---

## 5. Rich Results & Ongoing SEO Monitoring Checklist

1. **Schema Validation (Post-Deploy):**
   - Test `https://svasc.ac.in/` and `https://svasc.ac.in/program/bsc-computer-science` in:
     - [Google Rich Results Test](https://search.google.com/test/rich-results)
     - [Schema.org Validator](https://validator.schema.org/)
2. **Monthly Search Console & Analytics KPIs:**
   - Total Impressions & Clicks for branded terms (`SVASC`, `Shree Venkateshwara Arts and Science College`)
   - Location keywords (`Arts and Science College in Erode`, `College in Gobichettipalayam`, `UG Courses in Erode`)
   - Average Position & CTR by landing page (`/`, `/programms`, `/admission`, `/placement`)
   - Indexing Coverage: Valid Indexed vs Excluded / Duplicate / Crawl Errors
   - Legacy `svasc.org` impression drop vs `svasc.ac.in` impression rise
