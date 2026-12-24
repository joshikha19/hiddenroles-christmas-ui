import React, { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import CompanyLogo from './CompanyLogo.jsx';

export default function CompanyMarquee({
  title = 'Real openings from companies you actually want',
  subtitle = 'Our board pulls live, direct roles from these employers and hundreds more.',
  companies = [],
  variant = 'default', // 'default' | 'elite'
  theme = 'dark', // 'light' | 'dark'
  id,
}) {
  const [paused, setPaused] = useState(false);
  const loopItems = [...companies, ...companies];
  const isElite = variant === 'elite';
  const isLight = theme === 'light';

  return (
    <section id={id} className="my-20 scroll-mt-24">
      <div className="mx-auto max-w-2xl px-4 text-center">
        <h2
          className={`text-2xl font-bold tracking-tight sm:text-3xl ${
            isLight ? 'text-cream-ink' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        <p className={`mt-2.5 text-sm ${isLight ? 'text-cream-muted' : 'text-muted'}`}>
          {subtitle}
        </p>
      </div>

      <div className="hr-marquee-mask relative mt-9 overflow-hidden py-2">
        <div
          className={`hr-marquee-track gap-3.5 ${paused ? 'paused' : ''}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {loopItems.map((name, idx) => (
            <div
              key={`${name}-${idx}`}
              className={`flex h-16 shrink-0 items-center gap-3 rounded-2xl border px-4 pr-6 transition-all duration-150 hover:-translate-y-0.5 ${
                isLight
                  ? 'border-cream-line bg-white text-cream-ink shadow-[0_2px_10px_rgba(17,19,21,0.03)] hover:border-black/15'
                  : isElite
                    ? 'border-[#D4AF37]/25 bg-surface text-[#F0D78C] hover:border-[#D4AF37]/55'
                    : 'border-line bg-surface text-ink/90 hover:border-line-hover'
              }`}
            >
              <CompanyLogo
                company={name}
                size="sm"
                shape="rounded"
                theme={isLight ? 'light' : 'dark'}
              />
              <span className="whitespace-nowrap text-[14.5px] font-semibold tracking-tight">
                {name}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play company ticker' : 'Pause company ticker'}
          className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
            isLight
              ? 'border-cream-line bg-white text-cream-ink shadow-sm hover:bg-cream'
              : isElite
                ? 'border-[#D4AF37]/30 bg-surface text-[#E5C76B] hover:border-[#D4AF37]/60'
                : 'border-line bg-surface text-muted hover:border-line-hover hover:text-ink'
          }`}
        >
          {paused ? (
            <Play className="h-3.5 w-3.5 translate-x-[1px]" />
          ) : (
            <Pause className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </section>
  );
}
