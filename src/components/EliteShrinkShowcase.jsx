import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import CompanyLogo from './CompanyLogo.jsx';

const ELITE_HIGHLIGHTS = [
  { name: 'Jane Street', track: 'Quant & Prop' },
  { name: 'OpenAI', track: 'Frontier AI' },
  { name: 'Anthropic', track: 'Frontier AI' },
  { name: 'Optiver', track: 'Quant & Prop' },
  { name: 'Databricks', track: 'Data & Infra' },
  { name: 'Stripe', track: 'Big Tech' },
];

export default function EliteShrinkShowcase({ eliteCount = 0 }) {
  const sectionRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;

    const update = () => {
      rafId = null;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      // Starts shrinking once the top of the card enters the upper-middle viewport
      const start = vh * 0.45;
      const end = -rect.height * 0.4;
      const raw = (start - rect.top) / (start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      setProgress(clamped);
    };

    const onScroll = () => {
      if (rafId == null) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Smooth Slate-inspired shrink: full-width (1.0) -> focused card (0.86)
  const scale = 1 - progress * 0.14;
  const radius = 28 + progress * 16;
  const shadowAlpha = 0.08 + progress * 0.14;

  return (
    <section
      id="section-elite"
      ref={sectionRef}
      className="relative mx-auto my-20 max-w-6xl scroll-mt-24 px-1 sm:my-24"
    >
      <div
        className="overflow-hidden bg-amberhub p-7 text-cream-ink transition-[box-shadow] duration-150 sm:p-12 lg:p-14"
        style={{
          transform: `scale(${scale.toFixed(4)})`,
          borderRadius: `${radius.toFixed(1)}px`,
          transformOrigin: 'center top',
          boxShadow: `0 30px 70px -24px rgba(17, 19, 21, ${shadowAlpha.toFixed(3)})`,
          willChange: 'transform, border-radius',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-ink px-3 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-amberhub">
            <Sparkles className="h-3 w-3" />
            HiddenRoles Elite
          </span>
          <span className="font-mono text-xs font-medium text-cream-ink/75">
            {eliteCount > 0 ? `${eliteCount.toLocaleString()} live elite openings` : 'Rolling-admissions feed'}
          </span>
        </div>

        <div className="mt-8 grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-3xl font-bold leading-[1.08] tracking-tight text-cream-ink sm:text-5xl">
              FAANG, Quant &amp; IB portals before they flood LinkedIn.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-cream-ink/80">
              Skip middlemen and reposts. Apply directly on the firm&apos;s official career
              portal within hours of posting.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/elite"
                className="inline-flex items-center gap-2 rounded-full bg-cream-ink px-6 py-3 text-sm font-semibold text-white transition-transform duration-150 hover:scale-[1.02]"
              >
                <span>Enter Elite Hub</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/elite/start"
                className="inline-flex items-center gap-2 rounded-full border border-cream-ink/25 bg-white/55 px-5 py-3 text-sm font-semibold text-cream-ink transition-colors hover:bg-white/80"
              >
                Take 4-step match
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/95 p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-cream-muted">
                  Direct Firm Portals
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Synced 2h
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {ELITE_HIGHLIGHTS.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center gap-2.5 rounded-2xl border border-cream-line bg-cream/70 p-2.5"
                  >
                    <CompanyLogo company={item.name} size="sm" shape="rounded" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-cream-ink">
                        {item.name}
                      </div>
                      <div className="truncate font-mono text-[9.5px] text-cream-muted">
                        {item.track}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
