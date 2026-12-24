# HiddenRoles by Westrel — Milestone & Launch Plan

> Single source of truth tracking progress across **HiddenRoles** (`hiddenroles.westrel.tech`) and **HiddenRoles Elite** (`elite.westrel.tech`).

---

## Completed

### Milestone 1: Core Product & Global Job Engine (Done)
- [x] **Landing (`/`)**, **5-step Quiz (`/start`)**, **Personalized Paywall (`/unlock`)**, **Dashboard (`/jobs`)**, **Shared Login (`/login`)**.
- [x] **Zero ATS provider names** anywhere in frontend UI, copy, meta tags, or `public/jobs.json`.
- [x] **6 live public direct-employer ingestion adapters** in `backend/sync_jobs.py` (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Personio XML).
- [x] **Automated board verifier** (`backend/verify_companies.py --prune`).
- [x] **228 verified boards · 208 active employers · 8,632 fresh global openings** (incl. **517 India jobs**, **Airbus**, **Cisco**, **Verizon**, **Philips**, **Bosch**, **Freshworks**, **Sutherland**, **Nagarro**, **PwC**, **Accenture**, **Personio**, **Prewave**, **Clark**).
- [x] **Live Stats Strip**, **Region filter**, **Company Type pills**, **Bengaluru↔Bangalore** & **Gurgaon↔Gurugram** aliases, `Remote` / `Salary listed` filters, pagination (`Show more`).
- [x] **GitHub Actions 4-hour auto-sync** live on private repo [`yashwanthjack/hiddenroles-web`](https://github.com/yashwanthjack/hiddenroles-web) (`$0/month`).

### Milestone 2: HiddenRoles Elite (`/elite`) (Done)
- [x] **Elite Landing (`/elite`)**, **4-step Quiz (`/elite/start`)**, **Elite Paywall (`/elite/unlock`)**, **Elite Dashboard (`/elite/jobs`)**.
- [x] **Brushed champagne-gold Elite theme** (`#D4AF37` / `#E5C76B` micro-accents) + visible **`✦ ELITE`** pill in navbar & hero.
- [x] **Infinite scrolling company marquee** (`CompanyMarquee.jsx`) with Play/Pause toggle on both `/` and `/elite`.
- [x] **4,810 live Elite openings** across Big Tech, Frontier AI Labs, IB / Finance, and Quant & Prop (**Jane Street, Optiver, IMC, DRW, Jump Trading, Point72, AQR, WorldQuant, Graviton, Qube Research, OpenAI, Anthropic, Harvey, Cognition, CoreWeave**).
- [x] **v2 Instant WhatsApp & Email Alerts teaser** card on `/elite`.

### Milestone 3: Cashfree Payments & Auto-Region Pricing (Done in Code)
- [x] `GET /api/region` — Cloudflare `request.cf.country` auto-detects `INR` (India) vs. `USD` (Global).
- [x] `POST /api/checkout` — Server-enforced Cashfree v3 Checkout (`₹199`/`$9.99` Weekly, `₹499`/`$19.99` Monthly, `₹1,999`/`$49` Lifetime, `₹999`/`$29` Elite Monthly, `₹2,999`/`$79` Elite Lifetime).
- [x] `POST /api/webhooks/cashfree` — HMAC-SHA256 signature verification + `public.user_entitlements` upsert (unlocks bundle Lifetime buyers across HiddenRoles + Elite).
- [x] `GET /api/verify-payment` + `POST → 303 GET` redirect handlers (`functions/jobs.js`, `functions/elite/jobs.js`) eliminating HTTP 405 errors.

---

## Remaining

### Milestone 4: UI Polish & UX Upgrades (Next)
- [ ] **Cashfree return banners on `/jobs` and `/elite/jobs`** — show clean Success / Pending / Failed banner + `Try again` button when returning with `?order_id=` or `?subscription_id=`.
- [ ] **Fix city input width & initial quiz pre-fill edge cases** (e.g., long city names like `San Francisco`).
- [ ] **Clean mobile navbar & filter drawer** polish on iPhone Safari (`390px` width).
- [ ] **Saved / Bookmarked Jobs** (local-first star icon on each job card + "Saved" filter tab).
- [ ] **Company Logo / Visual Polish** inside `CompanyMarquee` and job cards.
- [ ] **Empty-state suggestions** (e.g., if `Chennai + Quant` has 0 results, suggest expanding to `India` or `All Tracks`).
- [ ] **Footer** matching Westrel brand (`© 2026 Westrel · Operated by Yashwanth Rajesh Kumar`, links to `westrel.tech/privacy`, `/terms`, `/refunds`, `support@westrel.tech`).
- [ ] **Already owned / Current plan** state on `/unlock` & `/elite/unlock` for signed-in paid users.

### Milestone 5: Deploy `hiddenroles.westrel.tech` & `elite.westrel.tech`
- [ ] Run `supabase/schema.sql` (`user_entitlements` + `hidden_roles_jobs`) in Supabase SQL Editor.
- [ ] Connect `yashwanthjack/hiddenroles-web` to **Cloudflare Pages** (`npm run build` / `dist`).
- [ ] Attach custom domain **`hiddenroles.westrel.tech`** (and optional **`elite.westrel.tech`**).
- [ ] Add Cloudflare Pages env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, `CASHFREE_WEBHOOK_SECRET`, `CASHFREE_ENV`.
- [ ] Add webhook URL `https://hiddenroles.westrel.tech/api/webhooks/cashfree` in Cashfree Dashboard (Sandbox + Prod).
- [ ] Create the 4 recurring monthly plans in Cashfree when ready (`hiddenroles_pro_monthly_inr` ₹499, `_usd` $19.99, `hiddenroles_elite_monthly_inr` ₹999, `_usd` $29).
- [ ] Optional: add `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` to GitHub Actions secrets to mirror jobs into Postgres.

### Milestone 6: SEO, GEO & Growth
- [ ] Add `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`, and `JobPosting` / `FAQPage` JSON-LD.
- [ ] Verify `hiddenroles.westrel.tech` in **Google Search Console** & **Bing Webmaster Tools**.
- [ ] Link HiddenRoles from `westrel.tech` home page & `westrel.tech/llms.txt`.
- [ ] Launch post on LinkedIn (`linkedin.com/company/westrel`) & X (`@iamyash_offl`).

### Milestone 7: v2 Features (Post-Launch)
- [ ] **Instant Email Alerts** (via existing Resend SMTP) when new roles match a user's track/city.
- [ ] **WhatsApp Job Alerts** for Elite subscribers.
- [ ] **Smart job freshness monitoring** (drop roles whose `apply_url` returns 404).
- [ ] **Generic `schema.org/JobPosting` JSON-LD Adapter (Custom Career Sites):** Fetch public career listing / detail pages and scan `<script type="application/ld+json">` for `"@type": "JobPosting"` (`title`, `hiringOrganization.name`, `jobLocation`, `jobLocationType`, `datePosted`, `validThrough`, `url`) — unlocks custom enterprise/bank portals like **Citi**, **TCS**, **Wipro**, **Infosys**, etc. with one lightweight parser (zero per-site DOM selectors).
- [ ] **More global enterprise & India boards** (expand past 250+ verified employers).
