import React from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import CompanyLogo from './CompanyLogo.jsx';
import { formatRelativeTime } from '../lib/jobs.js';

function JobCard({ job, interactive = true, blurred = false, theme = 'dark' }) {
  const freshness = formatRelativeTime(job.posted_at);
  const isLight = theme === 'light';

  const cardSurface = isLight
    ? 'rounded-2xl border border-cream-line bg-white text-cream-ink shadow-[0_2px_10px_rgba(17,19,21,0.03)] transition-all duration-150 hover:border-black/20 hover:shadow-[0_10px_28px_-14px_rgba(17,19,21,0.16)]'
    : 'hr-card-hover';

  const cardStatic = isLight
    ? 'rounded-2xl border border-cream-line bg-white text-cream-ink shadow-[0_2px_10px_rgba(17,19,21,0.03)]'
    : 'hr-card';

  const cardBody = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3.5">
        <CompanyLogo
          company={job.company}
          size="md"
          shape="rounded"
          theme={isLight ? 'light' : 'dark'}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`truncate text-[15px] font-semibold ${
                isLight ? 'text-cream-ink' : 'text-ink'
              }`}
            >
              {job.title}
            </h3>
          </div>
          <div
            className={`mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs ${
              isLight ? 'text-cream-muted' : 'text-muted'
            }`}
          >
            <span className={`font-medium ${isLight ? 'text-cream-ink' : 'text-ink/85'}`}>
              {job.company}
            </span>
            <span className={isLight ? 'text-cream-line' : 'text-line-hover'}>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className={`h-3 w-3 ${isLight ? 'text-cream-muted' : 'text-faint'}`} />
              {job.location}
            </span>
            {job.is_remote && (
              <>
                <span className={isLight ? 'text-cream-line' : 'text-line-hover'}>·</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                    isLight
                      ? 'bg-cream text-cream-ink/80'
                      : 'border border-line bg-canvas text-muted'
                  }`}
                >
                  Remote
                </span>
              </>
            )}
            {job.company_type && (
              <>
                <span className={isLight ? 'text-cream-line' : 'text-line-hover'}>·</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                    isLight
                      ? 'bg-cream text-cream-muted'
                      : 'border border-line bg-canvas text-faint'
                  }`}
                >
                  {job.company_type}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-col sm:items-end sm:gap-1.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium ${
              isLight ? 'text-emerald-600' : 'text-live'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-live" />
            {freshness}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
              isLight
                ? 'bg-cream text-cream-ink/80'
                : 'border border-line bg-canvas text-muted'
            }`}
          >
            Direct Employer
          </span>
        </div>

        <div className="flex items-center gap-2">
          {job.salary_text && (
            <span
              className={`font-mono text-xs font-semibold ${
                isLight ? 'text-cream-ink' : 'text-ink'
              }`}
            >
              {job.salary_text}
            </span>
          )}
          {interactive && (
            <ArrowUpRight
              className={`h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${
                isLight
                  ? 'text-cream-muted group-hover:text-cream-ink'
                  : 'text-faint group-hover:text-ink'
              }`}
            />
          )}
        </div>
      </div>
    </div>
  );

  if (blurred) {
    return (
      <div className={`${cardStatic} pointer-events-none select-none p-4 opacity-45 blur-[3px]`}>
        {cardBody}
      </div>
    );
  }

  if (!interactive) {
    return <div className={`${cardStatic} p-4`}>{cardBody}</div>;
  }

  return (
    <a
      href={job.apply_url}
      target="_blank"
      rel="noreferrer noopener"
      className={`${cardSurface} group block p-4`}
    >
      {cardBody}
    </a>
  );
}

export default React.memo(JobCard);
