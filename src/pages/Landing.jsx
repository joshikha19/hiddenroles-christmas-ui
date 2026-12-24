import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import CompanyMarquee from '../components/CompanyMarquee.jsx';
import EliteShrinkShowcase from '../components/EliteShrinkShowcase.jsx';
import JobCard from '../components/JobCard.jsx';
import StageScrubber from '../components/StageScrubber.jsx';
import StatBentoDeck from '../components/StatBentoDeck.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { fetchJobsFeed, pickFeaturedJobs } from '../lib/jobs.js';

const MARQUEE_COMPANIES = [
  'Google',
  'Stripe',
  'Airbnb',
  'Airbus',
  'OpenAI',
  'Anthropic',
  'Databricks',
  'Cloudflare',
  'Cisco',
  'Verizon',
  'Philips',
  'Coinbase',
  'Robinhood',
  'Figma',
  'Notion',
  'MongoDB',
  'GitLab',
  'Bosch',
  'Freshworks',
  'Paytm',
  'Meesho',
  'CRED',
  'Toast',
  'Brex',
  'Ramp',
];

function readCachedStats() {
  try {
    const raw = localStorage.getItem('hiddenroles_stats_cache');
    return raw ? JSON.parse(raw) : { total: 0, companies: 0, usUk: 0, elite: 0 };
  } catch {
    return { total: 0, companies: 0, usUk: 0, elite: 0 };
  }
}

export default function Landing() {
  const { isDark } = useTheme();
  const cardTheme = isDark ? 'dark' : 'light';
  const [previewJobs, setPreviewJobs] = useState([]);
  const [stats, setStats] = useState(readCachedStats);

  useEffect(() => {
    let active = true;
    fetchJobsFeed()
      .then(({ jobs }) => {
        if (!active) return;
        const companySet = new Set();
        let usUk = 0;
        let elite = 0;
        for (const j of jobs) {
          companySet.add(j.company);
          if (j.region === 'United States' || j.region === 'UK & Ireland' || j.is_us) {
            usUk += 1;
          }
          if (j.tier === 'elite') elite += 1;
        }
        const nextStats = {
          total: jobs.length,
          companies: companySet.size,
          usUk,
          elite,
        };
        setStats(nextStats);
        try {
          localStorage.setItem('hiddenroles_stats_cache', JSON.stringify(nextStats));
        } catch {
          // Ignore storage errors
        }
        setPreviewJobs(pickFeaturedJobs(jobs, 3));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 pt-14 sm:px-6 sm:pt-20">
      {/* Editorial Warm Hero (Sandcastle-inspired) */}
      <section className="mx-auto max-w-5xl">
        <div
          className={`flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.18em] ${
            isDark ? 'text-muted' : 'text-cream-muted'
          }`}
        >
          <span className={`h-[1px] w-7 ${isDark ? 'bg-muted/60' : 'bg-cream-muted/60'}`} />
          <span>Direct-from-employer job index · Updated every 2 hours</span>
        </div>

        <div className="mt-6 grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1
              className={`text-5xl font-bold leading-[1.03] tracking-[-0.03em] sm:text-6xl lg:text-[68px] ${
                isDark ? 'text-ink' : 'text-cream-ink'
              }`}
            >
              Jobs hidden from LinkedIn and{' '}
              <span className="relative inline-block">
                Indeed.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 280 18"
                  fill="none"
                  className="absolute -bottom-2 left-0 w-full text-coral"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 12C68 3 185 2 277 10"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
          </div>

          <div className="lg:col-span-5 lg:pb-1">
            <p
              className={`text-base leading-relaxed sm:text-[17px] ${
                isDark ? 'text-muted' : 'text-cream-muted'
              }`}
            >
              Pulled straight from official company career pages so you apply first and direct —
              no recruiters, no reposts, no ghost jobs.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/start"
                className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-sm transition-transform duration-150 hover:scale-[1.02] ${
                  isDark ? 'bg-ink text-canvas' : 'bg-cream-ink text-white'
                }`}
              >
                <span>Find my hidden roles</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/jobs"
                className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold shadow-sm transition-colors ${
                  isDark
                    ? 'border-line bg-surface text-ink hover:border-line-hover'
                    : 'border-cream-line bg-white text-cream-ink hover:bg-cream'
                }`}
              >
                Browse live board
              </Link>
            </div>

            <div
              className={`mt-4 inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] ${
                isDark ? 'text-muted' : 'text-cream-muted'
              }`}
            >
              <ShieldCheck className={`h-3.5 w-3.5 ${isDark ? 'text-live' : 'text-emerald-600'}`} />
              <span>Verified openings · Direct employer links only</span>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Bento Index */}
      <StatBentoDeck
        totalJobs={stats.total}
        totalCompanies={stats.companies}
        usUkJobs={stats.usUk}
        isDark={isDark}
      />

      {/* Full-Color Real Logo Marquee */}
      <CompanyMarquee
        id="section-companies"
        theme={cardTheme}
        title="Real openings from companies you actually want"
        subtitle="Our board tracks live, direct roles from these employers and hundreds more worldwide."
        companies={MARQUEE_COMPANIES}
      />

      {/* Slate-inspired Scroll-Shrinking Golden Elite Showcase */}
      <EliteShrinkShowcase eliteCount={stats.elite} />

      {/* 3 Live Colorful Job Previews */}
      <section id="section-live" className="mx-auto mt-10 max-w-5xl scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <span
              className={`font-mono text-[11px] font-medium uppercase tracking-[0.14em] ${
                isDark ? 'text-muted' : 'text-cream-muted'
              }`}
            >
              Fresh from company career pages
            </span>
            <h2
              className={`mt-1 text-2xl font-bold tracking-tight sm:text-3xl ${
                isDark ? 'text-ink' : 'text-cream-ink'
              }`}
            >
              Apply before the crowd shows up
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
              isDark
                ? 'border-live/30 bg-live/10 text-live'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isDark ? 'bg-live' : 'bg-emerald-500'}`} />
            Synced live
          </span>
        </div>

        <div className="space-y-3">
          {previewJobs.length > 0 ? (
            previewJobs.map((job) => <JobCard key={job.id} job={job} theme={cardTheme} />)
          ) : (
            <div
              className={`rounded-2xl border p-6 text-center text-sm ${
                isDark
                  ? 'border-line bg-surface text-muted'
                  : 'border-cream-line bg-white text-cream-muted'
              }`}
            >
              Loading fresh direct openings…
            </div>
          )}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/start"
            className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform duration-150 hover:scale-[1.02] ${
              isDark ? 'bg-ink text-canvas' : 'bg-cream-ink text-white'
            }`}
          >
            <span>See all openings matched to your role</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Slate-inspired Floating Bottom Stage Scrubber */}
      <StageScrubber />
    </div>
  );
}
