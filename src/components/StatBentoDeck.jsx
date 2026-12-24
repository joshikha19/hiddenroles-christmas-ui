import React from 'react';
import { ArrowUpRight, Clock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import CompanyLogo from './CompanyLogo.jsx';

const ROLE_TAGS = ['Software', 'AI / ML', 'Product', 'Design', 'Data', 'Operations'];
const REGION_ROWS = [
  { name: 'United States', note: 'SF, NYC, Seattle, Austin' },
  { name: 'United Kingdom', note: 'London, Cambridge, Manchester' },
  { name: 'Canada', note: 'Toronto, Vancouver' },
  { name: 'Europe', note: 'Dublin, Berlin, Paris' },
  { name: 'Remote-first', note: 'US, UK & global' },
  { name: 'India & APAC', note: 'Bengaluru, Singapore' },
];
const SPOTLIGHT_COMPANIES = ['Google', 'Stripe', 'OpenAI', 'Databricks', 'Cisco', 'Airbus'];
const SYNC_SLOTS = [
  '00:00',
  '02:00',
  '04:00',
  '06:00',
  '08:00',
  '10:00',
  '12:00',
  '14:00',
  '16:00',
  '18:00',
  '20:00',
  '22:00',
];

export default function StatBentoDeck({
  totalJobs = 8632,
  totalCompanies = 208,
  usUkJobs = 4000,
  isDark = false,
}) {
  const displayJobs = totalJobs > 0 ? totalJobs.toLocaleString() : '—';
  const displayCompanies = totalCompanies > 0 ? `${totalCompanies}+` : '—';
  const displayUsUk = usUkJobs > 0 ? `${usUkJobs.toLocaleString()}+` : '—';

  const cardBase = isDark
    ? 'border-line bg-surface/90 text-ink'
    : 'border-cream-line bg-white/95 text-cream-ink shadow-[0_1px_2px_rgba(17,19,21,0.04)]';

  const contrastCard = isDark
    ? 'border-white/15 bg-[#0A0C0B] text-white'
    : 'border-cream-ink bg-cream-ink text-white shadow-[0_18px_40px_-24px_rgba(17,19,21,0.55)]';

  const subText = isDark ? 'text-muted' : 'text-cream-muted';
  const divider = isDark ? 'border-line' : 'border-cream-line';

  return (
    <section
      id="section-discover"
      className="relative mx-auto mt-16 max-w-6xl scroll-mt-24 px-2 sm:mt-20"
    >
      {/* Unified Architectural Bento Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Tile 1 (7 cols): Primary Openings Ledger */}
        <div
          className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-8 md:col-span-7 ${cardBase}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${subText}`}>
                Live index
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-sans text-5xl font-bold tracking-[-0.04em] tabular-nums sm:text-6xl">
                  {displayJobs}
                </span>
                <span className={`text-sm font-medium ${subText}`}>open roles</span>
              </div>
            </div>
            <Link
              to="/jobs"
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isDark
                  ? 'border-line bg-canvas text-ink hover:border-line-hover'
                  : 'border-cream-line bg-cream text-cream-ink hover:bg-cream-line/70'
              }`}
              aria-label="Open live job board"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <p className={`mt-4 max-w-md text-sm leading-relaxed ${subText}`}>
            Indexed straight from official company career pages—skipping aggregator reposts,
            staffing spam, and stale listings.
          </p>

          <div className={`mt-7 border-t pt-5 ${divider}`}>
            <div className={`mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${subText}`}>
              Core categories
            </div>
            <div className="flex flex-wrap gap-2">
              {ROLE_TAGS.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    isDark
                      ? 'border-line bg-canvas text-ink/90'
                      : 'border-cream-line bg-cream/70 text-cream-ink'
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Tile 2 (5 cols): High-Contrast Sync Cadence */}
        <div
          className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-8 md:col-span-5 ${contrastCard}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/60">
              Employers tracked
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/70">
              <Clock className="h-3 w-3" />
              2h refresh
            </span>
          </div>

          <div className="my-5">
            <div className="font-sans text-5xl font-bold tracking-[-0.04em] tabular-nums sm:text-6xl">
              {displayCompanies}
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-white/70">
              Product companies, global consultancies, trading firms, and mid-market engineering
              teams.
            </p>
          </div>

          {/* Real 24h Sync Schedule Ticks */}
          <div className="border-t border-white/15 pt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-white/55">
              <span>Daily sync schedule (UTC)</span>
              <span className="font-semibold text-white/85">12× / day</span>
            </div>
            <div className="grid grid-cols-12 gap-1">
              {SYNC_SLOTS.map((slot, idx) => (
                <div key={slot} className="text-center">
                  <div
                    className={`h-1.5 rounded-full ${
                      idx === 8 ? 'bg-[#E5C76B]' : 'bg-white/25'
                    }`}
                  />
                  <div className="mt-1.5 text-[9.5px] font-medium text-white/60 tabular-nums">
                    {idx % 2 === 0 ? slot.slice(0, 2) : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tile 3 (5 cols): Global Coverage Directory (US & UK prioritized) */}
        <div
          className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-7 md:col-span-5 ${cardBase}`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <div className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${subText}`}>
                Coverage
              </div>
              <div className="mt-1 font-sans text-3xl font-bold tracking-tight tabular-nums">
                9+ markets
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${subText}`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Direct only
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5">
            {REGION_ROWS.map((row) => (
              <div
                key={row.name}
                className={`border-b pb-2 ${divider}`}
              >
                <div className="text-xs font-semibold">{row.name}</div>
                <div className={`mt-0.5 text-[11px] ${subText}`}>{row.note}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tile 4 (7 cols): US, UK & Global Hiring Hubs */}
        <div
          className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-7 md:col-span-7 ${cardBase}`}
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${subText}`}>
                US &amp; UK focus
              </div>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="font-sans text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                  {displayUsUk}
                </span>
                <span className={`text-sm ${subText}`}>roles across US &amp; UK</span>
              </div>
            </div>
            <div className={`text-[11px] font-medium ${subText}`}>
              SF · NYC · Seattle · Austin · London · Dublin
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {SPOTLIGHT_COMPANIES.map((company) => (
              <div
                key={company}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors ${
                  isDark
                    ? 'border-line bg-canvas/80 hover:border-line-hover'
                    : 'border-cream-line bg-cream/45 hover:bg-cream'
                }`}
              >
                <CompanyLogo
                  company={company}
                  size="sm"
                  shape="rounded"
                  theme={isDark ? 'dark' : 'light'}
                />
                <span className="truncate text-xs font-medium">{company}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
