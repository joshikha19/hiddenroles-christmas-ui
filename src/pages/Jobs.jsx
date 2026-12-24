import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, Search, ShieldCheck } from 'lucide-react';
import JobCard from '../components/JobCard.jsx';
import GlassSelect from '../components/GlassSelect.jsx';
import Pagination from '../components/Pagination.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import {
  AUTH_CHANGE_EVENT,
  fetchEntitlement,
  getStoredSession,
  isSignedInSession,
} from '../lib/auth.js';
import {
  COMPANY_TYPES,
  fetchJobsFeed,
  formatRelativeTime,
  inferRoleCategory,
  pickFeaturedJobs,
  REGION_FILTERS,
  ROLE_CATEGORIES,
} from '../lib/jobs.js';

const PLAN_LABELS = {
  weekly_sprint: '1-Week Sprint',
  monthly_pro: '1-Month Pro',
  lifetime_pass: 'Lifetime Pass',
  elite_monthly: 'Elite Monthly',
  elite_lifetime: 'Elite Lifetime',
};

export default function Jobs() {
  const [searchParams] = useSearchParams();
  const { isDark } = useTheme();
  const cardTheme = isDark ? 'dark' : 'light';
  const [session, setSession] = useState(() => getStoredSession());
  const isSignedIn = isSignedInSession(session);
  const [access, setAccess] = useState(null);
  const [verifyingReturn, setVerifyingReturn] = useState(false);
  const [returnBanner, setReturnBanner] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(() => {
    const loc = searchParams.get('loc') || '';
    return loc.toLowerCase().includes('remote');
  });
  const [cityFilter, setCityFilter] = useState(() => {
    const loc = searchParams.get('loc') || '';
    return loc && !loc.toLowerCase().includes('remote') ? loc.split('/')[0].trim() : '';
  });
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [roleFilter, setRoleFilter] = useState(() => {
    const r = searchParams.get('role');
    return r && ROLE_CATEGORIES.includes(r) ? r : 'All';
  });
  const [salaryOnly, setSalaryOnly] = useState(false);
  const [companyTypeFilter, setCompanyTypeFilter] = useState('All Types');
  const [freshness, setFreshness] = useState('all'); // 'all' | '24h' | '7d'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);
  const resultsRef = useRef(null);

  // Sync auth session & load real entitlement from Supabase (only when logged in)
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
    fetchEntitlement(session, 'hiddenroles').then((ent) => {
      if (!active) return;
      if (ent.hasAccess) {
        setAccess({
          plan: ent.plan,
          planName: PLAN_LABELS[ent.plan] || 'HiddenRoles Pro',
          status: ent.status,
          verified: true,
        });
        return;
      }
      // Local dev preview ONLY when signed in & bound to the same verified userId
      if (import.meta.env.DEV) {
        try {
          const raw =
            localStorage.getItem('hiddenroles_elite_demo_access') ||
            localStorage.getItem('hiddenroles_demo_access');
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

  // Verify Cashfree payment return (?subscription_id=... or ?order_id=...)
  useEffect(() => {
    const subId = searchParams.get('subscription_id');
    const orderId = searchParams.get('order_id');
    if (!subId && !orderId) return;
    if (!isSignedInSession(session)) {
      setReturnBanner({
        type: 'pending',
        text: 'Log in with the email used at checkout to verify and activate your plan.',
      });
      return;
    }

    let active = true;
    setVerifyingReturn(true);
    const param = subId
      ? `subscription_id=${encodeURIComponent(subId)}`
      : `order_id=${encodeURIComponent(orderId)}`;

    fetch(`/api/verify-payment?${param}`, { cache: 'no-store' })
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        if (!active) return;
        if (data?.active || data?.status === 'ACTIVE' || data?.status === 'PAID') {
          setAccess({
            plan: data.plan || 'monthly_pro',
            planName: data.planName || PLAN_LABELS[data.plan] || 'HiddenRoles Pro',
            price: data.price || '',
            verified: true,
          });
          setReturnBanner({ type: 'success', text: 'Payment verified! Full job board unlocked.' });
        } else {
          setReturnBanner({
            type: 'pending',
            text: data?.message || 'Payment was not completed yet. Complete checkout to unlock all openings.',
          });
        }
      })
      .catch(() => {
        if (active) {
          setReturnBanner({
            type: 'pending',
            text: 'Could not verify payment status right now. Refresh or contact support@westrel.tech.',
          });
        }
      })
      .finally(() => {
        if (active) setVerifyingReturn(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams, session]);

  useEffect(() => {
    let active = true;
    fetchJobsFeed()
      .then((data) => {
        if (!active) return;
        setJobs(data.jobs);
        setUpdatedAt(data.updatedAt);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const companies = new Set();
    let last24h = 0;
    let withSalary = 0;
    for (const j of jobs) {
      companies.add(j.company);
      if (now - new Date(j.posted_at).getTime() <= 24 * 60 * 60 * 1000) last24h += 1;
      if (j.salary_text) withSalary += 1;
    }
    return {
      total: jobs.length,
      companies: companies.size,
      last24h,
      withSalary,
    };
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const city = cityFilter.trim().toLowerCase();
    const now = Date.now();

    return jobs.filter((job) => {
      if (remoteOnly && !job.is_remote) return false;
      if (salaryOnly && !job.salary_text) return false;
      if (companyTypeFilter !== 'All Types' && (job.company_type || 'Mid-Market') !== companyTypeFilter) {
        return false;
      }
      if (regionFilter !== 'All Regions') {
        const jobRegion = job.region || (job.is_us ? 'United States' : 'Other');
        if (regionFilter === 'Global Remote') {
          if (!job.is_remote) return false;
        } else if (jobRegion !== regionFilter) {
          return false;
        }
      }
      if (city) {
        const locLower = job._loc ?? `${job.location || ''}`.toLowerCase();
        const cityAliases =
          city === 'bengaluru' || city === 'bangalore'
            ? ['bengaluru', 'bangalore']
            : city === 'gurgaon' || city === 'gurugram'
              ? ['gurgaon', 'gurugram']
              : [city];
        if (!cityAliases.some((alias) => locLower.includes(alias))) return false;
      }
      if (roleFilter !== 'All' && inferRoleCategory(job) !== roleFilter) return false;
      if (freshness === '24h') {
        const ts = job._ts ?? new Date(job.posted_at).getTime();
        if (now - ts > 24 * 60 * 60 * 1000) return false;
      } else if (freshness === '7d') {
        const ts = job._ts ?? new Date(job.posted_at).getTime();
        if (now - ts > 7 * 24 * 60 * 60 * 1000) return false;
      }
      if (q) {
        const hay = job._hay ?? `${job.title} ${job.company} ${job.location} ${job.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, query, remoteOnly, salaryOnly, companyTypeFilter, regionFilter, cityFilter, roleFilter, freshness]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query, remoteOnly, salaryOnly, companyTypeFilter, regionFilter, cityFilter, roleFilter, freshness, pageSize]);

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

  const isDevPreview = import.meta.env.DEV && searchParams.get('preview') === '1';
  const hasAccess = (isSignedIn && Boolean(access)) || isDevPreview;
  const lockedShowcase = useMemo(() => pickFeaturedJobs(filtered, 6), [filtered]);
  const previewJobs = lockedShowcase.slice(0, 3);
  const blurredJobs = lockedShowcase.slice(3, 6);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-6 sm:pt-12">
      {/* Return Status Banner */}
      {verifyingReturn && (
        <div className="mb-5 rounded-2xl border border-cream-line bg-white px-4 py-3 text-xs font-medium text-cream-ink shadow-sm">
          Verifying your payment…
        </div>
      )}

      {returnBanner && (
        <div
          className={`mb-5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-sm ${
            returnBanner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {returnBanner.text}
        </div>
      )}

      {/* Unlocked Access Banner */}
      {hasAccess && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              <strong>{access?.planName || 'HiddenRoles Pro (Dev Preview)'}</strong> active
              {access?.price ? ` (${access.price}` : ''}
              {!access?.verified ? ' · local dev preview' : ''}
              {access?.plan === 'lifetime_pass' ? ' · CarryOn Pro bonus included' : ''}
              {access?.price ? ')' : ''}.
            </span>
          </div>
          {!access?.verified && (
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem('hiddenroles_demo_access');
                  localStorage.removeItem('hiddenroles_elite_demo_access');
                } catch {}
                setAccess(null);
              }}
              className="font-mono text-[11px] text-emerald-800 underline underline-offset-4 hover:opacity-75"
            >
              Reset preview
            </button>
          )}
        </div>
      )}

      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1
            className={`text-3xl font-bold tracking-tight sm:text-4xl ${
              isDark ? 'text-ink' : 'text-cream-ink'
            }`}
          >
            Global Direct Employer Openings
          </h1>
        </div>
        <div className={`font-mono text-xs ${isDark ? 'text-muted' : 'text-cream-muted'}`}>
          <span className={`font-semibold ${isDark ? 'text-ink' : 'text-cream-ink'}`}>
            {filtered.length.toLocaleString()}
          </span>{' '}
          openings matched
        </div>
      </div>

      {/* Colorful Bento Mini Stats Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl bg-blush p-4 text-cream-ink shadow-sm">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-forest/80">
            Total Live
          </div>
          <div className="mt-1 font-sans text-2xl font-bold tracking-tight sm:text-3xl">
            {stats.total.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-forest p-4 text-white shadow-sm">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#9AF066]">
            Employers
          </div>
          <div className="mt-1 font-sans text-2xl font-bold tracking-tight sm:text-3xl">
            {stats.companies}
          </div>
        </div>
        <div className="rounded-2xl border border-cream-line bg-white p-4 text-cream-ink shadow-sm">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-cream-muted">
            Last 24h
          </div>
          <div className="mt-1 font-sans text-2xl font-bold tracking-tight text-emerald-600 sm:text-3xl">
            {stats.last24h}
          </div>
        </div>
        <div className="rounded-2xl bg-limepop p-4 text-cream-ink shadow-sm">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-forest/80">
            With Salary
          </div>
          <div className="mt-1 font-sans text-2xl font-bold tracking-tight sm:text-3xl">
            {stats.withSalary.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filter Card */}
      <div
        className={`mt-6 rounded-3xl border p-4 shadow-sm sm:p-5 ${
          isDark ? 'border-line bg-surface' : 'border-cream-line bg-white'
        } ${!hasAccess ? 'opacity-80' : ''}`}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isDark ? 'text-faint' : 'text-cream-muted'
              }`}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={!hasAccess}
              placeholder={hasAccess ? 'Search role, company, or keyword…' : 'Unlock to search all openings…'}
              className={`w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm focus:outline-none disabled:cursor-not-allowed ${
                isDark
                  ? 'border-line bg-canvas text-ink placeholder:text-faint focus:border-line-hover'
                  : 'border-cream-line bg-cream text-cream-ink placeholder:text-cream-muted/75 focus:border-cream-ink'
              }`}
            />
          </div>

          <GlassSelect
            value={regionFilter}
            onChange={setRegionFilter}
            disabled={!hasAccess}
            ariaLabel="Filter by region"
            isDark={isDark}
            options={REGION_FILTERS}
            className="md:col-span-2"
          />

          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            disabled={!hasAccess}
            placeholder="City / country…"
            className={`rounded-xl border px-3 py-2.5 text-sm focus:outline-none disabled:cursor-not-allowed md:col-span-2 ${
              isDark
                ? 'border-line bg-canvas text-ink placeholder:text-faint focus:border-line-hover'
                : 'border-cream-line bg-cream text-cream-ink placeholder:text-cream-muted/75 focus:border-cream-ink'
            }`}
          />

          <GlassSelect
            value={roleFilter}
            onChange={setRoleFilter}
            disabled={!hasAccess}
            ariaLabel="Filter by role category"
            isDark={isDark}
            options={[{ value: 'All', label: 'All roles' }, ...ROLE_CATEGORIES.map((r) => ({ value: r, label: r }))]}
            className="md:col-span-2"
          />

          <GlassSelect
            value={freshness}
            onChange={setFreshness}
            disabled={!hasAccess}
            ariaLabel="Filter by freshness"
            isDark={isDark}
            align="right"
            options={[
              { value: 'all', label: 'Last 30d' },
              { value: '7d', label: 'Last 7d' },
              { value: '24h', label: 'Last 24h' },
            ]}
            className="md:col-span-2"
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {COMPANY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              disabled={!hasAccess}
              onClick={() => setCompanyTypeFilter(type)}
              className={`rounded-full px-3 py-1 font-mono text-[10.5px] font-medium transition-colors disabled:cursor-not-allowed ${
                companyTypeFilter === type
                  ? isDark
                    ? 'bg-ink text-canvas'
                    : 'bg-cream-ink text-white'
                  : isDark
                    ? 'border border-line bg-canvas text-muted hover:text-ink'
                    : 'bg-cream text-cream-muted hover:text-cream-ink'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div
          className={`mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 ${
            isDark ? 'border-line' : 'border-cream-line'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!hasAccess}
              onClick={() => setRemoteOnly((v) => !v)}
              className={`rounded-full px-3.5 py-1 font-mono text-[11px] font-medium transition-colors disabled:cursor-not-allowed ${
                remoteOnly
                  ? 'bg-forest text-white'
                  : isDark
                    ? 'border border-line bg-canvas text-muted hover:text-ink'
                    : 'bg-cream text-cream-ink/80 hover:bg-cream-line/60'
              }`}
            >
              Remote
            </button>
            <button
              type="button"
              disabled={!hasAccess}
              onClick={() => setSalaryOnly((v) => !v)}
              className={`rounded-full px-3.5 py-1 font-mono text-[11px] font-medium transition-colors disabled:cursor-not-allowed ${
                salaryOnly
                  ? 'bg-forest text-white'
                  : isDark
                    ? 'border border-line bg-canvas text-muted hover:text-ink'
                    : 'bg-cream text-cream-ink/80 hover:bg-cream-line/60'
              }`}
            >
              Salary listed
            </button>
          </div>

          {hasAccess &&
            (query ||
              cityFilter ||
              remoteOnly ||
              salaryOnly ||
              companyTypeFilter !== 'All Types' ||
              regionFilter !== 'All Regions' ||
              roleFilter !== 'All' ||
              freshness !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCityFilter('');
                  setRemoteOnly(false);
                  setSalaryOnly(false);
                  setCompanyTypeFilter('All Types');
                  setRegionFilter('All Regions');
                  setRoleFilter('All');
                  setFreshness('all');
                }}
                className="text-xs font-medium text-cream-muted transition-colors hover:text-cream-ink"
              >
                Reset filters
              </button>
            )}
        </div>
      </div>

      {/* Results — Gated behind payment when locked */}
      <div ref={resultsRef} className="mt-6 scroll-mt-24 space-y-3">
        {loading ? (
          <div
            className={`rounded-2xl border p-8 text-center text-sm shadow-sm ${
              isDark
                ? 'border-line bg-surface text-muted'
                : 'border-cream-line bg-white text-cream-muted'
            }`}
          >
            Loading direct employer openings…
          </div>
        ) : !hasAccess ? (
          <>
            <div className="mb-2 flex items-center justify-between px-1">
              <span
                className={`font-mono text-[11px] font-medium uppercase tracking-[0.12em] ${
                  isDark ? 'text-muted' : 'text-cream-muted'
                }`}
              >
                Free preview · 3 of {stats.total.toLocaleString()} live openings
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                  isDark ? 'text-muted' : 'text-cream-muted'
                }`}
              >
                <Lock className="h-3 w-3" />
                Locked
              </span>
            </div>

            {previewJobs.map((job) => (
              <JobCard key={job.id} job={job} theme={cardTheme} interactive={false} />
            ))}

            {/* Blurred Jobs + Clean Paywall Overlay */}
            <div className="relative min-h-[320px] pt-1">
              <div className="space-y-3">
                {blurredJobs.map((job) => (
                  <JobCard key={job.id} job={job} theme={cardTheme} blurred />
                ))}
              </div>

              <div className="absolute inset-0 flex items-center justify-center p-4">
                <div
                  className={`w-full max-w-md rounded-3xl border p-7 text-center backdrop-blur-md ${
                    isDark
                      ? 'border-line bg-[#111114]/95 text-ink shadow-2xl'
                      : 'border-cream-line bg-white text-cream-ink shadow-[0_24px_60px_-20px_rgba(17,19,21,0.22)]'
                  }`}
                >
                  <div
                    className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${
                      isDark ? 'bg-ink text-canvas' : 'bg-cream-ink text-white'
                    }`}
                  >
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2
                    className={`mt-4 text-xl font-bold tracking-tight ${
                      isDark ? 'text-ink' : 'text-cream-ink'
                    }`}
                  >
                    Unlock all {stats.total.toLocaleString()} direct openings
                  </h2>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      isDark ? 'text-muted' : 'text-cream-muted'
                    }`}
                  >
                    Get instant direct-employer apply links, live 2-hour updates, and full search
                    &amp; filter access worldwide.
                  </p>

                  <div className="mt-6 flex flex-col gap-2.5">
                    <Link
                      to="/unlock"
                      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform duration-150 hover:scale-[1.02] ${
                        isDark ? 'bg-ink text-canvas' : 'bg-cream-ink text-white'
                      }`}
                    >
                      <span>Unlock full access</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/start"
                      className={`inline-flex items-center justify-center rounded-full border px-5 py-2.5 text-xs font-semibold transition-colors ${
                        isDark
                          ? 'border-line bg-canvas text-ink hover:border-line-hover'
                          : 'border-cream-line bg-cream text-cream-ink hover:bg-cream-line/60'
                      }`}
                    >
                      Take 5-step match quiz first
                    </Link>
                  </div>

                  <div
                    className={`mt-4 inline-flex items-center gap-1.5 font-mono text-[10.5px] ${
                      isDark ? 'text-muted' : 'text-cream-muted'
                    }`}
                  >
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${isDark ? 'text-live' : 'text-emerald-600'}`}
                    />
                    {isSignedIn ? (
                      <span>
                        Signed in as{' '}
                        <span className={isDark ? 'text-ink' : 'font-semibold text-cream-ink'}>
                          {session?.user?.email}
                        </span>{' '}
                        · No active HiddenRoles plan
                      </span>
                    ) : (
                      <span>
                        Already paid?{' '}
                        <Link
                          to="/login"
                          className={`underline underline-offset-2 ${
                            isDark ? 'font-semibold text-ink' : 'font-semibold text-cream-ink'
                          }`}
                        >
                          Log in
                        </Link>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : filtered.length > 0 ? (
          <>
            {paginatedJobs.map((job) => (
              <JobCard key={job.id} job={job} theme={cardTheme} />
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
              isDark={isDark}
            />
          </>
        ) : (
          <div className="rounded-2xl border border-cream-line bg-white p-8 text-center shadow-sm">
            <div className="text-sm font-semibold text-cream-ink">No matching openings found</div>
            <p className="mt-1 text-xs text-cream-muted">
              Try clearing a filter or searching a broader keyword.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
