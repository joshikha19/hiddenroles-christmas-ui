import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, Search } from 'lucide-react';
import EliteJobCard from '../components/EliteJobCard.jsx';
import GlassSelect from '../components/GlassSelect.jsx';
import Pagination from '../components/Pagination.jsx';
import {
  AUTH_CHANGE_EVENT,
  fetchEntitlement,
  getStoredSession,
  isSignedInSession,
} from '../lib/auth.js';
import {
  fetchJobsFeed,
  formatRelativeTime,
  inferEliteLevel,
} from '../lib/jobs.js';

const TRACK_TABS = [
  { id: 'all', label: 'All' },
  { id: 'big_tech', label: 'Big Tech' },
  { id: 'ai_labs', label: 'Applied AI' },
  { id: 'quant', label: 'Quant' },
  { id: 'ib_finance', label: 'Banking' },
];

const LEVEL_OPTIONS = ['All Levels', 'New Grad / Intern', 'Experienced (2–5 yrs)', 'Senior / Staff / VP'];
const LOC_OPTIONS = ['All Locations', 'NYC', 'SF', 'Chicago', 'Seattle', 'Remote', 'London'];

const ELITE_PLAN_LABELS = {
  elite_monthly: 'Elite Monthly',
  elite_lifetime: 'Elite Lifetime',
  lifetime_pass: 'Lifetime Pass',
};

export default function EliteJobs() {
  const [searchParams] = useSearchParams();
  const [session, setSession] = useState(() => getStoredSession());
  const isSignedIn = isSignedInSession(session);
  const [access, setAccess] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState(() => searchParams.get('track') || 'all');
  const [level, setLevel] = useState('All Levels');
  const [loc, setLoc] = useState('All Locations');
  const [freshness, setFreshness] = useState('all'); // 'all' | '4h' | '24h' | '7d'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const resultsRef = useRef(null);

  useEffect(() => {
    const onAuth = (e) => setSession(e?.detail ?? getStoredSession());
    window.addEventListener(AUTH_CHANGE_EVENT, onAuth);
    window.addEventListener('storage', onAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuth);
      window.removeEventListener('storage', onAuth);
    };
  }, []);

  useEffect(() => {
    if (!isSignedInSession(session)) {
      setAccess(null);
      return undefined;
    }
    let active = true;
    fetchEntitlement(session, 'hiddenroles_elite').then((ent) => {
      if (!active) return;
      if (ent.hasAccess) {
        setAccess({
          plan: ent.plan,
          planName: ELITE_PLAN_LABELS[ent.plan] || 'HiddenRoles Elite',
          verified: true,
        });
        return;
      }
      if (import.meta.env.DEV) {
        try {
          const raw = localStorage.getItem('hiddenroles_elite_demo_access');
          const parsed = raw ? JSON.parse(raw) : null;
          if (parsed?.devPreview && parsed.userId === session.user.id) {
            setAccess({ ...parsed, verified: false });
            return;
          }
        } catch {}
      }
      setAccess(null);
    });
    return () => {
      active = false;
    };
  }, [session]);

  const isDevPreview = import.meta.env.DEV && searchParams.get('preview') === '1';
  const hasAccess = (isSignedIn && Boolean(access)) || isDevPreview;

  useEffect(() => {
    const prev = document.title;
    document.title = 'HiddenRoles Elite — Live FAANG, Quant & IB Feed';
    let active = true;
    fetchJobsFeed()
      .then((data) => {
        if (!active) return;
        setJobs(data.jobs.filter((j) => j.tier === 'elite'));
        setUpdatedAt(data.updatedAt);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.title = prev;
    };
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const firms = new Set();
    let last24h = 0;
    let last4h = 0;
    for (const j of jobs) {
      firms.add(j.company);
      const age = now - (j._ts ?? new Date(j.posted_at).getTime());
      if (age <= 24 * 60 * 60 * 1000) last24h += 1;
      if (age <= 4 * 60 * 60 * 1000) last4h += 1;
    }
    return { total: jobs.length, firms: firms.size, last24h, last4h };
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();

    return jobs.filter((job) => {
      if (track !== 'all' && job.track !== track) return false;
      if (level !== 'All Levels' && inferEliteLevel(job) !== level) return false;
      if (loc !== 'All Locations') {
        const l = job._loc ?? `${job.location || ''}`.toLowerCase();
        if (loc === 'NYC' && !l.includes('new york') && !l.includes('nyc')) return false;
        if (loc === 'SF' && !l.includes('san francisco') && !l.includes('bay area')) return false;
        if (loc === 'Chicago' && !l.includes('chicago')) return false;
        if (loc === 'Seattle' && !l.includes('seattle')) return false;
        if (loc === 'Remote' && !job.is_remote) return false;
        if (loc === 'London' && !l.includes('london') && !l.includes('united kingdom') && !l.includes('uk')) return false;
      }
      const age = now - (job._ts ?? new Date(job.posted_at).getTime());
      if (freshness === '4h' && age > 4 * 60 * 60 * 1000) return false;
      if (freshness === '24h' && age > 24 * 60 * 60 * 1000) return false;
      if (freshness === '7d' && age > 7 * 24 * 60 * 60 * 1000) return false;
      if (q) {
        const hay = job._hay ?? `${job.title} ${job.company} ${job.location} ${job.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, query, track, level, loc, freshness]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query, track, level, loc, freshness, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedJobs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handlePageChange = (page) => {
    const next = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(next);
    if (resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-10 sm:px-6 sm:pt-12">
      {hasAccess && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-live/30 bg-live/[0.07] px-4 py-3 text-xs text-ink">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-live" />
            <span>
              <strong>{access?.planName || 'HiddenRoles Elite (Dev Preview)'}</strong> active
              {!access?.verified ? ' · local dev preview' : ''}
              {access?.plan === 'elite_lifetime' ? ' · CarryOn Pro included' : ''}.
            </span>
          </div>
          {!access?.verified && (
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('hiddenroles_elite_demo_access');
                } catch {}
                setAccess(null);
              }}
              className="font-mono text-[11px] text-muted underline underline-offset-4 hover:text-ink"
            >
              Reset preview
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] text-live">
            <span className="h-1.5 w-1.5 rounded-full bg-live" />
            <span>
              Direct firm portals
              {updatedAt ? ` · Updated ${formatRelativeTime(updatedAt).replace('Posted ', '')}` : ''}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Elite Direct Openings
          </h1>
        </div>
        <div className="font-mono text-xs text-muted">
          <span className="text-ink">{filtered.length}</span> roles shown
        </div>
      </div>

      {/* Stats Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-zinc-800 bg-surface px-4 py-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-faint">Elite Live</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#E4E4E7]">{stats.total.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-surface px-4 py-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-faint">Target Firms</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#E4E4E7]">{stats.firms}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-surface px-4 py-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-faint">Last 24h</div>
          <div className="mt-1 font-mono text-lg font-semibold text-live">{stats.last24h}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-surface px-4 py-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-faint">Last 4h</div>
          <div className="mt-1 font-mono text-lg font-semibold text-live">{stats.last4h}</div>
        </div>
      </div>

      {/* Elite Filter Bar */}
      <div className="mt-5 rounded-xl border border-zinc-800 bg-surface p-4">
        <div className="flex flex-wrap items-center gap-5 border-b border-zinc-800 pb-0">
          {TRACK_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTrack(t.id)}
              className={`relative pb-3 text-[13px] font-medium transition-colors ${
                track === t.id
                  ? 'text-[#E5C76B]'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
              {track === t.id && (
                <span className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-[#D4AF37]" />
              )}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search firm, quant role, infra, banking…"
              className="w-full rounded-lg border border-zinc-800 bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-faint focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <GlassSelect
            value={level}
            onChange={setLevel}
            ariaLabel="Filter by level"
            isDark
            options={LEVEL_OPTIONS}
            className="md:col-span-3"
          />

          <GlassSelect
            value={loc}
            onChange={setLoc}
            ariaLabel="Filter by location"
            isDark
            options={LOC_OPTIONS}
            className="md:col-span-2"
          />

          <GlassSelect
            value={freshness}
            onChange={setFreshness}
            ariaLabel="Filter by freshness"
            isDark
            align="right"
            options={[
              { value: 'all', label: 'Last 30d' },
              { value: '7d', label: 'Last 7d' },
              { value: '24h', label: 'Last 24h' },
              { value: '4h', label: 'Last 4h' },
            ]}
            className="md:col-span-2"
          />
        </div>
      </div>

      {/* Results */}
      <div ref={resultsRef} className="mt-6 scroll-mt-24 space-y-3">
        {loading ? (
          <div className="hr-card p-8 text-center text-sm text-muted">
            Loading direct firm openings…
          </div>
        ) : !hasAccess ? (
          <>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#E5C76B]/80">
                Free preview · 3 of {stats.total.toLocaleString()} elite openings
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-faint">
                <Lock className="h-3 w-3" />
                Locked
              </span>
            </div>

            {(filtered.length > 0 ? filtered : jobs).slice(0, 3).map((job) => (
              <EliteJobCard key={job.id} job={job} interactive={false} />
            ))}

            <div className="relative min-h-[320px] pt-1">
              <div className="space-y-3">
                {(filtered.length > 3 ? filtered : jobs).slice(3, 6).map((job) => (
                  <EliteJobCard key={job.id} job={job} blurred />
                ))}
              </div>
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/35 bg-[#111114]/95 p-7 text-center shadow-2xl backdrop-blur-md">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#E5C76B]">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-ink">
                    Unlock all {stats.total.toLocaleString()} Elite openings
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    Direct FAANG, Quant, AI Labs &amp; IB firm portal links synced every 2 hours.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5">
                    <Link to="/elite/unlock" className="hr-btn-gold w-full justify-center py-3 text-sm font-semibold">
                      <span>Unlock Elite Access</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    {isSignedIn ? (
                      <span className="text-xs text-muted">
                        Signed in as <span className="text-ink">{session?.user?.email}</span> · No active Elite plan
                      </span>
                    ) : (
                      <Link to="/login" className="text-xs text-muted underline underline-offset-4 hover:text-ink">
                        Already paid? Log in
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : filtered.length > 0 ? (
          <>
            {paginatedJobs.map((job) => (
              <EliteJobCard key={job.id} job={job} />
            ))}
            <Pagination
              currentPage={safePage}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={handlePageChange}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              isDark
            />
          </>
        ) : (
          <div className="hr-card p-8 text-center">
            <div className="text-sm font-medium text-ink">No matching elite openings</div>
            <p className="mt-1 text-xs text-muted">Try widening your freshness window or track filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
