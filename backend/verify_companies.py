"""
Automated board verifier for HiddenRoles by Westrel.
Checks every entry in `backend/companies.json` and reports which boards are
actively returning jobs. Pass `--prune` to automatically remove dead boards.
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

import httpx

COMPANIES_PATH = Path(__file__).resolve().parent / "companies.json"


async def check_entry(client: httpx.AsyncClient, sem: asyncio.Semaphore, entry: dict) -> tuple[dict, bool, int]:
    provider = entry["ats"].lower()
    async with sem:
        try:
            if provider == "greenhouse":
                url = f"https://boards-api.greenhouse.io/v1/boards/{entry['slug']}/jobs"
                r = await client.get(url)
                if r.status_code == 200:
                    count = len(r.json().get("jobs", []))
                    return entry, count > 0, count
            elif provider == "lever":
                url = f"https://api.lever.co/v0/postings/{entry['slug']}?mode=json"
                r = await client.get(url)
                if r.status_code == 200 and isinstance(r.json(), list):
                    count = len(r.json())
                    return entry, count > 0, count
            elif provider == "ashby":
                url = f"https://api.ashbyhq.com/posting-api/job-board/{entry['slug']}"
                r = await client.get(url)
                if r.status_code == 200:
                    count = len(r.json().get("jobs", []))
                    return entry, count > 0, count
            elif provider == "workday":
                base = f"https://{entry['tenant']}.{entry['wd']}.myworkdayjobs.com"
                url = f"{base}/wday/cxs/{entry['tenant']}/{entry['site']}/jobs"
                r = await client.post(url, json={"appliedFacets": {}, "limit": 1, "offset": 0, "searchText": ""})
                if r.status_code == 200:
                    count = int(r.json().get("total", 0))
                    return entry, count > 0, count
            elif provider == "smartrecruiters":
                url = f"https://api.smartrecruiters.com/v1/companies/{entry['slug']}/postings?limit=1&offset=0"
                r = await client.get(url)
                if r.status_code == 200:
                    count = int(r.json().get("totalFound", 0))
                    return entry, count > 0, count
            elif provider == "personio":
                url = f"https://{entry['slug']}.jobs.personio.com/xml?language=en"
                r = await client.get(url)
                if r.status_code == 200:
                    count = r.text.count("<position>")
                    return entry, count > 0, count
        except Exception:
            pass
    return entry, False, 0


async def main() -> None:
    prune = "--prune" in sys.argv
    entries = json.loads(COMPANIES_PATH.read_text(encoding="utf-8"))
    sem = asyncio.Semaphore(14)
    async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
        results = await asyncio.gather(*(check_entry(client, sem, e) for e in entries))

    live = [e for e, ok, _ in results if ok]
    dead = [(e, c) for e, ok, c in results if not ok]
    print(f"[verify] Checked {len(entries)} boards -> {len(live)} live, {len(dead)} dead/empty")

    if prune:
        COMPANIES_PATH.write_text(json.dumps(live, indent=2), encoding="utf-8")
        print(f"[verify] Pruned {len(dead)} dead entries. Saved {len(live)} verified boards -> {COMPANIES_PATH}")


if __name__ == "__main__":
    asyncio.run(main())
