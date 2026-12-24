import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, ShieldCheck } from 'lucide-react';
import CompanyMarquee from '../components/CompanyMarquee.jsx';
import EliteJobCard from '../components/EliteJobCard.jsx';
import { fetchJobsFeed } from '../lib/jobs.js';

const TRACK_SEGMENTS = ['Big Tech', 'Applied AI', 'Trading & Quant', 'Banking & IB'];

const ELITE_MARQUEE = [
  'Jane Street',
  'Optiver',
  'IMC Trading',
  'DRW',
  'Jump Trading',
  'Point72',
  'AQR',
  'WorldQuant',
  'Graviton',
  'Qube Research',
  'OpenAI',
  'Anthropic',
  'Databricks',
  'CoreWeave',
  'Harvey',
  'Cognition',
  'Stripe',
  'Coinbase',
  'Robinhood',
  'Palantir',
  'Salesforce',
  'Airbus',
];

export default function EliteLanding() {
  const [previewJobs, setPreviewJobs] = useState([]);
  const [eliteCount, setEliteCount] = useState(0);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'HiddenRoles Elite by Westrel — Direct FAANG, Quant & IB Roles';

    let active = true;
    fetchJobsFeed()
      .then(({ jobs }) => {
        if (!active) return;
        const elite = jobs.filter((j) => j.tier === 'elite');
        setEliteCount(elite.length);

        const picks = [];
        for (const track of ['quant', 'ai_labs', 'ib_finance', 'big_tech']) {
          const found =
            elite.find((j) => j.track === track && j.salary_text) ||
            elite.find((j) => j.track === track);
          if (found && picks.length < 3) picks.push(found);
        }
        setPreviewJobs(picks.length > 0 ? picks : elite.slice(0, 3));
      })
      .catch(() => {});

    return () => {
      active = false;
      document.title = prevTitle;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-16 sm:px-6 sm:pt-24">
      {/* Subtle Champagne-Gold Radial Glow */}
      <section className="relative mx-auto max-w-3xl text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 h-56 w-[520px] -translate-x-1/2 rounded-full bg-[#D4AF37]/[0.08] blur-[90px]"
        />

        <div className="relative inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#E5C76B]/85">
          <span className="h-px w-5 bg-[#D4AF37]/60" />
          <span>
            Refreshed every 2 hours
            {eliteCount > 0 ? ` · ${eliteCount.toLocaleString()} roles` : ''}
          </span>
          <span className="h-px w-5 bg-[#D4AF37]/60" />
        </div>

        <h1 className="relative mt-6 text-4xl font-semibold tracking-tight text-ink sm:text-6xl">
          Apply directly to{' '}
          <span className="text-[#E5C76B]">top desks &amp; labs</span>{' '}
          before the rush.
        </h1>

        <p className="relative mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          These firms review early applicants first. We pull links straight from their own
          hiring pages within hours of posting.
        </p>

        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/elite/start"
            className="hr-btn-gold px-6 py-3 text-sm font-semibold"
          >
            <span>Find my target firms</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/elite/jobs" className="hr-btn-secondary border-zinc-700 px-5 py-3 text-sm">
            Browse live feed
          </Link>
        </div>

        {/* Hairline Track Index Bar */}
        <div className="relative mt-9 inline-flex flex-wrap items-center justify-center divide-x divide-zinc-800 rounded-xl border border-zinc-800/90 bg-surface/60 px-2 py-2">
          {TRACK_SEGMENTS.map((segment) => (
            <span
              key={segment}
              className="px-4 font-mono text-[11px] tracking-[0.04em] text-zinc-300"
            >
              {segment}
            </span>
          ))}
        </div>

        <div className="relative mt-4 block font-mono text-[11px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E5C76B]/75" />
            <span>Straight to each firm&apos;s official career page</span>
          </span>
        </div>
      </section>

      {/* Infinite Scrolling Elite Firms Marquee */}
      <CompanyMarquee
        title="Direct portals from the firms candidates chase"
        subtitle="Quant trading desks, frontier AI labs, Big Tech, and investment banking — synced every 2 hours."
        companies={ELITE_MARQUEE}
        variant="elite"
      />

      {/* 3 Live High-Comp Preview Cards */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#E5C76B]/75">
            Fresh from direct firm portals
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-live">
            <span className="h-1.5 w-1.5 rounded-full bg-live" />
            Live
          </span>
        </div>

        <div className="space-y-3">
          {previewJobs.length > 0 ? (
            previewJobs.map((job) => <EliteJobCard key={job.id} job={job} />)
          ) : (
            <div className="hr-card p-6 text-center text-sm text-muted">
              Loading live direct firm openings…
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/elite/start"
            className="inline-flex items-center gap-1.5 text-sm text-[#E5C76B] transition-opacity hover:opacity-80"
          >
            <span>Match openings to your exact track &amp; level</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* v2 Coming Soon: Instant WhatsApp & Email Alerts */}
      <section className="mt-16">
        <div className="rounded-xl border border-[#D4AF37]/25 bg-surface p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C76B]">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-ink">
                    Instant WhatsApp &amp; Email Alerts
                  </h3>
                  <span className="hr-elite-pill text-[9px]">Coming in v2</span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  Get notified within minutes whenever a new FAANG, Quant, or IB role posts on a
                  direct firm portal — so you apply among the first candidates.
                </p>
              </div>
            </div>
            <Link to="/elite/start" className="hr-btn-secondary shrink-0 border-[#D4AF37]/30 text-xs text-[#E5C76B] hover:border-[#D4AF37]/60">
              Lock in Elite early →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
