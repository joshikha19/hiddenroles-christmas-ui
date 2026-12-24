# HiddenRoles by Westrel (`hiddenroles.westrel.tech`)

Direct-from-employer US job board pulled straight from company career pages before roles get flooded on LinkedIn and Indeed.

## Stack
- **Frontend:** React + Vite + Tailwind CSS (Cloudflare Pages ready with `public/_redirects`)
- **Job Sync Worker:** Python (`httpx` + `asyncio`) running every 4 hours via GitHub Actions (`.github/workflows/sync_jobs.yml`)
- **Auth & Entitlements:** Shared Supabase Auth project with `.westrel.tech` cookie domain (`SameSite=Lax; Secure`) + `public.user_entitlements` table

## Quick Start

### 1. Sync live US direct-employer jobs
```bash
pip install -r backend/requirements.txt
python backend/sync_jobs.py
```
This pulls fresh openings (≤30 days old, US locations tagged) from the 30 US tech companies seeded in `backend/companies.json` and writes normalized records to `public/jobs.json`.

Optional Postgres upsert: set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your environment (or GitHub Actions secrets) after running `supabase/schema.sql`.

### 2. Start the frontend
```bash
npm install
npm run dev
```
Runs at `http://localhost:5174`.

### 3. Build for Cloudflare Pages
```bash
npm run build
```
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Env vars:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
