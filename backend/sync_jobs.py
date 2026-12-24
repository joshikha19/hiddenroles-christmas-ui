"""
HiddenRoles by Westrel — Direct Employer Global Job Sync Worker

Pulls live job openings directly from public, unauthenticated career-page JSON
endpoints for Greenhouse, Lever, Ashby, and Workday, normalizes them with
region + company_type tags, filters to fresh openings (<= 30 days old), and
writes `public/jobs.json`.

Optionally upserts directly into Supabase Postgres when SUPABASE_URL and
SUPABASE_SERVICE_ROLE_KEY are set in the environment.

NOTE: Provider names stay strictly inside this backend script. They are never
emitted into `public/jobs.json` or any frontend-facing payload.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent
COMPANIES_PATH = Path(__file__).resolve().parent / "companies.json"
OUTPUT_PATH = ROOT_DIR / "public" / "jobs.json"

MAX_AGE_DAYS = 30
REQUEST_TIMEOUT = 15.0
MAX_CONCURRENCY = 12
WORKDAY_PAGES = 2
WORKDAY_PAGE_SIZE = 20

US_KEYWORDS = (
    "united states",
    "remote - us",
    "remote (us)",
    "remote, us",
    "us remote",
    "usa",
    "u.s.",
    "san francisco",
    "bay area",
    "new york",
    "nyc",
    "austin",
    "seattle",
    "boston",
    "chicago",
    "los angeles",
    "denver",
    "atlanta",
    "miami",
    "dallas",
    "washington, dc",
    "north america",
    "americas",
)

US_WORD_RE = re.compile(r"\bUS\b")
USD_RANGE_RE = re.compile(
    r"\$\s*[\d,]{2,7}(?:\.\d+)?[kK]?\s*(?:-|–|to)\s*\$\s*[\d,]{2,7}(?:\.\d+)?[kK]?"
)
WORKDAY_DAYS_RE = re.compile(r"(\d+)\s+day", re.IGNORECASE)


def make_job_id(company: str, external_id: str, apply_url: str) -> str:
    raw = f"{company.lower()}::{external_id}::{apply_url}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def is_us_location(location: str) -> bool:
    if not location:
        return False
    lower = location.lower()
    if any(kw in lower for kw in US_KEYWORDS):
        return True
    return bool(US_WORD_RE.search(location))


def is_remote_location(location: str, title: str = "") -> bool:
    combined = f"{location} {title}".lower()
    return "remote" in combined or "distributed" in combined or "anywhere" in combined


def detect_region(location: str, is_remote: bool) -> str:
    lower = (location or "").lower()
    if is_us_location(location):
        return "United States"
    if any(k in lower for k in ("india", "bengaluru", "bangalore", "hyderabad", "mumbai", "pune", "delhi", "noida", "gurgaon", "gurugram", "chennai", "kolkata")):
        return "India"
    if any(k in lower for k in ("united kingdom", "london", "uk", "manchester", "edinburgh", "dublin", "ireland")):
        return "UK & Ireland"
    if any(k in lower for k in ("canada", "toronto", "vancouver", "montreal", "ottawa", "waterloo")):
        return "Canada"
    if any(k in lower for k in ("germany", "berlin", "munich", "france", "paris", "netherlands", "amsterdam", "spain", "madrid", "barcelona", "sweden", "stockholm", "poland", "warsaw", "zurich", "switzerland", "europe", "emea", "italy", "milan", "portugal", "lisbon", "austria", "vienna", "belgium", "brussels", "denmark", "copenhagen", "norway", "oslo", "finland", "helsinki", "czech", "prague", "romania", "bucharest", "ukraine", "bulgaria")):
        return "Europe"
    if any(k in lower for k in ("singapore", "australia", "sydney", "melbourne", "japan", "tokyo", "korea", "seoul", "taiwan", "hong kong", "philippines", "manila", "vietnam", "indonesia", "apac", "new zealand", "auckland", "malaysia", "thailand")):
        return "APAC"
    if any(k in lower for k in ("brazil", "mexico", "argentina", "colombia", "latam", "latin america", "sao paulo", "mexico city", "chile", "peru", "uruguay")):
        return "LATAM"
    if is_remote or any(k in lower for k in ("global", "worldwide", "anywhere")):
        return "Global Remote"
    return "Other"


def parse_iso_datetime(raw: Any) -> datetime | None:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        ts = raw / 1000.0 if raw > 10_000_000_000 else float(raw)
        try:
            return datetime.fromtimestamp(ts, tz=timezone.utc)
        except (OSError, ValueError):
            return None
    if isinstance(raw, str):
        value = raw.strip()
        if not value:
            return None
        if value.endswith("Z"):
            value = value[:-1] + "+00:00"
        try:
            dt = datetime.fromisoformat(value)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc)
        except ValueError:
            return None
    return None


def parse_workday_posted_on(text: str | None) -> datetime | None:
    if not text:
        return None
    lower = text.lower()
    now = datetime.now(timezone.utc)
    if "today" in lower or "just posted" in lower:
        return now
    if "yesterday" in lower:
        return now - timedelta(days=1)
    if "30+" in lower:
        return now - timedelta(days=31)
    match = WORKDAY_DAYS_RE.search(lower)
    if match:
        days = int(match.group(1))
        return now - timedelta(days=days)
    return now - timedelta(days=7)


def extract_salary_text(*texts: str | None) -> str | None:
    for text in texts:
        if not text:
            continue
        match = USD_RANGE_RE.search(text)
        if match:
            cleaned = re.sub(r"\s+", " ", match.group(0)).strip()
            return cleaned
    return None


def normalize_job(
    *,
    company: str,
    company_type: str,
    tier: str,
    track: str | None,
    external_id: str,
    title: str,
    location: str,
    department: str,
    apply_url: str,
    posted_at: datetime | None,
    salary_text: str | None,
) -> dict[str, Any] | None:
    if not title or not apply_url or not posted_at:
        return None

    cutoff = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    if posted_at < cutoff:
        return None

    loc = (location or "Global Remote").strip()
    is_us = is_us_location(loc)
    is_remote = is_remote_location(loc, title)
    region = detect_region(loc, is_remote)

    # Public normalized record — intentionally omits any ATS provider name.
    return {
        "id": make_job_id(company, external_id, apply_url),
        "company": company,
        "company_type": company_type or "Mid-Market",
        "tier": "elite" if tier == "elite" else "standard",
        "track": track or None,
        "title": title.strip(),
        "location": loc,
        "region": region,
        "is_remote": is_remote,
        "is_us": is_us,
        "department": (department or "General").strip(),
        "apply_url": apply_url.strip(),
        "posted_at": posted_at.isoformat().replace("+00:00", "Z"),
        "salary_text": salary_text or None,
    }


async def fetch_greenhouse(
    client: httpx.AsyncClient, company: str, company_type: str, tier: str, track: str | None, slug: str
) -> list[dict[str, Any]]:
    url = f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true"
    resp = await client.get(url)
    if resp.status_code != 200:
        return []
    payload = resp.json()
    results: list[dict[str, Any]] = []
    for item in payload.get("jobs", []):
        departments = item.get("departments") or []
        dept_name = departments[0].get("name", "General") if departments else "General"
        loc_name = (item.get("location") or {}).get("name", "")
        posted = parse_iso_datetime(item.get("first_published") or item.get("updated_at"))
        salary = extract_salary_text(item.get("content"))
        normalized = normalize_job(
            company=company,
            company_type=company_type,
            tier=tier,
            track=track,
            external_id=str(item.get("id", "")),
            title=item.get("title", ""),
            location=loc_name,
            department=dept_name,
            apply_url=item.get("absolute_url", ""),
            posted_at=posted,
            salary_text=salary,
        )
        if normalized:
            results.append(normalized)
    return results


async def fetch_lever(
    client: httpx.AsyncClient, company: str, company_type: str, tier: str, track: str | None, slug: str
) -> list[dict[str, Any]]:
    url = f"https://api.lever.co/v0/postings/{slug}?mode=json"
    resp = await client.get(url)
    if resp.status_code != 200:
        return []
    payload = resp.json()
    if not isinstance(payload, list):
        return []
    results: list[dict[str, Any]] = []
    for item in payload:
        categories = item.get("categories") or {}
        loc_name = categories.get("location") or ""
        if not loc_name and item.get("country"):
            loc_name = str(item.get("country"))
        dept_name = categories.get("department") or categories.get("team") or "General"
        posted = parse_iso_datetime(item.get("createdAt"))
        salary_range = item.get("salaryRange")
        salary: str | None = None
        if isinstance(salary_range, dict) and salary_range.get("min") and salary_range.get("max"):
            currency = salary_range.get("currency", "USD")
            if str(currency).upper() == "USD":
                salary = f"${int(salary_range['min']):,} - ${int(salary_range['max']):,}"
        if not salary:
            salary = extract_salary_text(item.get("descriptionPlain"), item.get("salaryDescription"))
        normalized = normalize_job(
            company=company,
            company_type=company_type,
            tier=tier,
            track=track,
            external_id=str(item.get("id", "")),
            title=item.get("text", ""),
            location=loc_name,
            department=dept_name,
            apply_url=item.get("hostedUrl", ""),
            posted_at=posted,
            salary_text=salary,
        )
        if normalized:
            results.append(normalized)
    return results


async def fetch_ashby(
    client: httpx.AsyncClient, company: str, company_type: str, tier: str, track: str | None, slug: str
) -> list[dict[str, Any]]:
    url = f"https://api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true"
    resp = await client.get(url)
    if resp.status_code != 200:
        return []
    payload = resp.json()
    results: list[dict[str, Any]] = []
    for item in payload.get("jobs", []):
        if item.get("isListed") is False:
            continue
        loc_name = item.get("location") or ""
        if item.get("isRemote") and "remote" not in loc_name.lower():
            loc_name = f"Remote - {loc_name}" if loc_name else "Global Remote"
        dept_name = item.get("department") or item.get("team") or "General"
        posted = parse_iso_datetime(item.get("publishedAt"))
        comp = item.get("compensation") or {}
        salary = comp.get("compensationTierSummary") if isinstance(comp, dict) else None
        if not salary:
            salary = extract_salary_text(item.get("descriptionPlain"))
        normalized = normalize_job(
            company=company,
            company_type=company_type,
            tier=tier,
            track=track,
            external_id=str(item.get("id", "")),
            title=item.get("title", ""),
            location=loc_name,
            department=dept_name,
            apply_url=item.get("jobUrl", ""),
            posted_at=posted,
            salary_text=salary,
        )
        if normalized:
            results.append(normalized)
    return results


async def fetch_workday(
    client: httpx.AsyncClient, company: str, company_type: str, tier: str, track: str | None, entry: dict[str, str]
) -> list[dict[str, Any]]:
    """
    Fetches fresh openings from Workday's public unauthenticated CXS JSON API.
    """
    tenant = entry.get("tenant", "")
    wd = entry.get("wd", "wd1")
    site = entry.get("site", "")
    if not tenant or not site:
        return []

    base_host = f"https://{tenant}.{wd}.myworkdayjobs.com"
    api_url = f"{base_host}/wday/cxs/{tenant}/{site}/jobs"
    results: list[dict[str, Any]] = []

    for page in range(WORKDAY_PAGES):
        resp = await client.post(
            api_url,
            json={
                "appliedFacets": {},
                "limit": WORKDAY_PAGE_SIZE,
                "offset": page * WORKDAY_PAGE_SIZE,
                "searchText": "",
            },
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            },
        )
        if resp.status_code != 200:
            break
        data = resp.json()
        postings = data.get("jobPostings") or []
        if not postings:
            break

        for item in postings:
            external_path = item.get("externalPath") or ""
            apply_url = f"{base_host}/{site}{external_path}" if external_path else ""
            posted = parse_workday_posted_on(item.get("postedOn"))
            loc_name = item.get("locationsText") or "Global"
            bullet_fields = item.get("bulletFields") or []
            ext_id = bullet_fields[0] if bullet_fields else external_path
            normalized = normalize_job(
                company=company,
                company_type=company_type,
                tier=tier,
                track=track,
                external_id=str(ext_id),
                title=item.get("title", ""),
                location=loc_name,
                department=company_type or "Enterprise",
                apply_url=apply_url,
                posted_at=posted,
                salary_text=None,
            )
            if normalized:
                results.append(normalized)

        if len(postings) < WORKDAY_PAGE_SIZE:
            break

    return results


async def fetch_smartrecruiters(
    client: httpx.AsyncClient, company: str, company_type: str, tier: str, track: str | None, slug: str
) -> list[dict[str, Any]]:
    """
    Fetches fresh openings from SmartRecruiters' public unauthenticated Posting API.
    """
    url = f"https://api.smartrecruiters.com/v1/companies/{slug}/postings?limit=100&offset=0"
    resp = await client.get(url)
    if resp.status_code != 200:
        return []
    payload = resp.json()
    results: list[dict[str, Any]] = []
    for item in payload.get("content", []):
        loc_obj = item.get("location") or {}
        city = loc_obj.get("city") or ""
        region_txt = loc_obj.get("region") or ""
        country = loc_obj.get("country") or ""
        loc_parts = [p for p in (city, region_txt, country.upper() if len(country) == 2 else country) if p]
        loc_name = ", ".join(loc_parts) if loc_parts else "Global"
        if loc_obj.get("remote") and "remote" not in loc_name.lower():
            loc_name = f"Remote - {loc_name}"
        dept_obj = item.get("department") or {}
        dept_name = dept_obj.get("label") or company_type or "General"
        posted = parse_iso_datetime(item.get("releasedDate"))
        posting_id = str(item.get("id", ""))
        apply_url = item.get("ref") or (f"https://jobs.smartrecruiters.com/{slug}/{posting_id}" if posting_id else "")
        # Ensure human-facing career portal URL instead of JSON ref URL
        if apply_url.startswith("https://api.smartrecruiters.com/"):
            apply_url = f"https://jobs.smartrecruiters.com/{slug}/{posting_id}"
        normalized = normalize_job(
            company=company,
            company_type=company_type,
            tier=tier,
            track=track,
            external_id=posting_id,
            title=item.get("name", ""),
            location=loc_name,
            department=dept_name,
            apply_url=apply_url,
            posted_at=posted,
            salary_text=None,
        )
        if normalized:
            results.append(normalized)
    return results


async def fetch_personio(
    client: httpx.AsyncClient, company: str, company_type: str, tier: str, track: str | None, slug: str
) -> list[dict[str, Any]]:
    """
    Fetches fresh English openings from Personio's public unpaginated XML feed.
    """
    url = f"https://{slug}.jobs.personio.com/xml?language=en"
    resp = await client.get(url)
    if resp.status_code != 200 or "<position>" not in resp.text:
        return []

    try:
        root = ET.fromstring(resp.text)
    except ET.ParseError:
        return []

    results: list[dict[str, Any]] = []
    for pos in root.findall("position"):
        ext_id = (pos.findtext("id") or "").strip()
        title = (pos.findtext("name") or "").strip()
        office = (pos.findtext("office") or "Europe").strip()
        dept = (pos.findtext("department") or company_type or "General").strip()
        posted = parse_iso_datetime(pos.findtext("createdAt"))
        apply_url = f"https://{slug}.jobs.personio.com/job/{ext_id}?language=en" if ext_id else f"https://{slug}.jobs.personio.com/?language=en"
        normalized = normalize_job(
            company=company,
            company_type=company_type,
            tier=tier,
            track=track,
            external_id=ext_id,
            title=title,
            location=office,
            department=dept,
            apply_url=apply_url,
            posted_at=posted,
            salary_text=None,
        )
        if normalized:
            results.append(normalized)
    return results


async def fetch_company(
    client: httpx.AsyncClient,
    semaphore: asyncio.Semaphore,
    entry: dict[str, str],
) -> list[dict[str, Any]]:
    name = entry["name"]
    provider = entry["ats"].lower()
    company_type = entry.get("type", "Mid-Market")
    tier = entry.get("tier", "standard")
    track = entry.get("track")
    slug = entry.get("slug", "")
    async with semaphore:
        try:
            if provider == "greenhouse":
                jobs = await fetch_greenhouse(client, name, company_type, tier, track, slug)
            elif provider == "lever":
                jobs = await fetch_lever(client, name, company_type, tier, track, slug)
            elif provider == "ashby":
                jobs = await fetch_ashby(client, name, company_type, tier, track, slug)
            elif provider == "workday":
                jobs = await fetch_workday(client, name, company_type, tier, track, entry)
            elif provider == "smartrecruiters":
                jobs = await fetch_smartrecruiters(client, name, company_type, tier, track, slug)
            elif provider == "personio":
                jobs = await fetch_personio(client, name, company_type, tier, track, slug)
            else:
                jobs = []
            if jobs:
                print(f"[sync] {name} ({company_type}, {tier}): {len(jobs)} fresh jobs")
            return jobs
        except Exception:
            return []


async def upsert_to_supabase(jobs: list[dict[str, Any]]) -> None:
    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not supabase_url or not service_key or not jobs:
        return

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=minimal",
    }

    batch_size = 200
    async with httpx.AsyncClient(timeout=20.0) as client:
        for i in range(0, len(jobs), batch_size):
            batch = jobs[i : i + batch_size]
            resp = await client.post(
                f"{supabase_url}/rest/v1/hidden_roles_jobs?on_conflict=id",
                headers=headers,
                json=batch,
            )
            if resp.status_code >= 300:
                print(f"[supabase] Batch {i // batch_size + 1} failed: {resp.status_code} {resp.text[:200]}")
            else:
                print(f"[supabase] Upserted {len(batch)} jobs (batch {i // batch_size + 1})")


async def main() -> None:
    companies = json.loads(COMPANIES_PATH.read_text(encoding="utf-8"))
    # Deduplicate company entries cleanly
    seen_keys: set[tuple[str, str, str]] = set()
    unique_companies: list[dict[str, str]] = []
    for entry in companies:
        key = (entry["ats"].lower(), entry.get("slug") or entry.get("tenant", ""), entry.get("site", ""))
        if key not in seen_keys:
            seen_keys.add(key)
            unique_companies.append(entry)

    semaphore = asyncio.Semaphore(MAX_CONCURRENCY)
    headers = {"User-Agent": "HiddenRolesByWestrel/1.0 (+https://hiddenroles.westrel.tech)"}

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT, headers=headers, follow_redirects=True) as client:
        batches = await asyncio.gather(
            *(fetch_company(client, semaphore, entry) for entry in unique_companies)
        )

    all_jobs: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    active_employers: set[str] = set()
    for batch in batches:
        for job in batch:
            if job["id"] not in seen_ids:
                seen_ids.add(job["id"])
                all_jobs.append(job)
                active_employers.add(job["company"])

    # Sort newest first
    all_jobs.sort(key=lambda j: j["posted_at"], reverse=True)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(
            {
                "updated_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                "count": len(all_jobs),
                "employers": len(active_employers),
                "jobs": all_jobs,
            },
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    print(f"[sync] Active employers: {len(active_employers)} | Total fresh global jobs: {len(all_jobs)} -> {OUTPUT_PATH}")

    await upsert_to_supabase(all_jobs)


if __name__ == "__main__":
    asyncio.run(main())
