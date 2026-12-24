import React from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import CompanyLogo from './CompanyLogo.jsx';
import { formatRelativeTime, getTrackLabel } from '../lib/jobs.js';

function EliteJobCard({ job, interactive = true, blurred = false }) {
  const freshness = formatRelativeTime(job.posted_at);
  const trackLabel = getTrackLabel(job.track);

  const body = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3.5">
        <CompanyLogo company={job.company} size="md" shape="rounded" theme="dark" />
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-medium text-ink">{job.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
            <span className="font-medium text-[#E4E4E7]">{job.company}</span>
            <span className="text-zinc-700">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-faint" />
              {job.location}
            </span>
            <span className="text-zinc-700">·</span>
            <span className="rounded-full border border-zinc-700/80 bg-canvas px-2 py-0.5 font-mono text-[10px] text-[#D4D4D8]">
              {trackLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-col sm:items-end sm:gap-1.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-live">
            <span className="h-1.5 w-1.5 rounded-full bg-live" />
            {freshness}
          </span>
          <span className="rounded-full border border-zinc-600/80 bg-zinc-900 px-2.5 py-0.5 font-mono text-[10px] text-[#E4E4E7]">
            Direct Firm Portal
          </span>
        </div>

        <div className="flex items-center gap-2">
          {job.salary_text && (
            <span className="font-mono text-xs font-medium text-[#E4E4E7]">
              {job.salary_text}
            </span>
          )}
          {interactive && (
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
          )}
        </div>
      </div>
    </div>
  );

  if (blurred) {
    return (
      <div className="pointer-events-none select-none rounded-2xl border border-zinc-800 bg-surface p-4 opacity-45 blur-[3px]">
        {body}
      </div>
    );
  }

  if (!interactive) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-surface p-4">
        {body}
      </div>
    );
  }

  return (
    <a
      href={job.apply_url}
      target="_blank"
      rel="noreferrer noopener"
      className="group block rounded-2xl border border-zinc-800 bg-surface p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D4AF37]/45"
    >
      {body}
    </a>
  );
}

export default React.memo(EliteJobCard);
