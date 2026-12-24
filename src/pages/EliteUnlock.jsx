import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CreditCard, Loader2, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import EliteJobCard from '../components/EliteJobCard.jsx';
import { AUTH_CHANGE_EVENT, getStoredSession, isSignedInSession } from '../lib/auth.js';
import { ELITE_TRACKS, fetchJobsFeed, filterEliteMatches } from '../lib/jobs.js';
import { detectCurrency, startCashfreeCheckout } from '../lib/payments.js';

const ELITE_PLANS = [
  {
    id: 'elite_monthly',
    product: 'hiddenroles_elite',
    name: 'Elite Monthly',
    prices: { USD: '$29', INR: '₹999' },
    interval: '/ month',
    subtitle: 'Full access to FAANG, Quant, IB & all standard HiddenRoles listings.',
    features: [
      'Direct FAANG, Frontier AI, Quant & IB portals',
      'Rolling-admissions freshness alerts (Last 4h / 24h)',
      'All standard HiddenRoles listings included',
    ],
  },
  {
    id: 'elite_lifetime',
    product: 'westrel_bundle',
    name: 'Elite Lifetime',
    prices: { USD: '$79', INR: '₹2,999' },
    interval: 'one-time',
    badge: 'Most Popular',
    bonus: 'Westrel CarryOn Pro included',
    subtitle: 'Permanent access to HiddenRoles + HiddenRoles Elite + CarryOn Pro.',
    features: [
      'Lifetime HiddenRoles + HiddenRoles Elite access',
      'Bonus: Westrel CarryOn Pro included',
      'Every future Quant, AI lab & IB firm added',
    ],
  },
];

export default function EliteUnlock() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [session, setSession] = useState(() => getStoredSession());
  const isSignedIn = isSignedInSession(session);
  const email = session?.user?.email || '';
  const [currency, setCurrency] = useState('USD');

  useEffect(() => {
    const onAuth = (e) => setSession(e?.detail ?? getStoredSession());
    window.addEventListener(AUTH_CHANGE_EVENT, onAuth);
    window.addEventListener('storage', onAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuth);
      window.removeEventListener('storage', onAuth);
    };
  }, []);
  const [selectedPlan, setSelectedPlan] = useState('elite_lifetime');
  const [matches, setMatches] = useState([]);
  const [processingMethod, setProcessingMethod] = useState(null);
  const [checkoutError, setCheckoutError] = useState(null);

  useEffect(() => {
    let active = true;
    detectCurrency().then((curr) => {
      if (active) setCurrency(curr);
    });
    return () => {
      active = false;
    };
  }, []);

  const hasProfile = useMemo(() => {
    const fromState = location.state?.answers;
    return Boolean(
      (fromState && (fromState.track || fromState.level || fromState.location || fromState.customLocation)) ||
        searchParams.get('track') ||
        searchParams.get('level') ||
        searchParams.get('location') ||
        searchParams.get('city')
    );
  }, [location.state, searchParams]);

  const answers = useMemo(() => {
    const fromState = location.state?.answers;
    return {
      name: (fromState?.name || searchParams.get('name') || '').trim(),
      track: fromState?.track || searchParams.get('track') || 'all',
      level: fromState?.level || searchParams.get('level') || '',
      location: fromState?.location || searchParams.get('location') || '',
      customLocation: fromState?.customLocation || searchParams.get('city') || '',
    };
  }, [location.state, searchParams]);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Unlock HiddenRoles Elite — Direct FAANG, Quant & IB Roles';
    let active = true;
    fetchJobsFeed()
      .then(({ jobs }) => {
        if (!active) return;
        setMatches(filterEliteMatches(jobs, answers));
      })
      .catch(() => {});
    return () => {
      active = false;
      document.title = prev;
    };
  }, [answers]);

  const previewJobs = matches.slice(0, 3);
  const blurredJobs = matches.slice(3, 6);
  const activePlan = ELITE_PLANS.find((p) => p.id === selectedPlan) || ELITE_PLANS[1];
  const activePrice = activePlan.prices[currency] || activePlan.prices.USD;
  const trackLabel = ELITE_TRACKS.find((t) => t.id === answers.track)?.short || 'All Tracks';

  const handleCheckout = async (method) => {
    if (processingMethod) return;
    setCheckoutError(null);
    if (!isSignedIn || !session?.user?.id || !email) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }

    setProcessingMethod(method);
    try {
      const result = await startCashfreeCheckout({
        plan: activePlan.id,
        currency,
        email: email.trim(),
        name: answers.name || session?.user?.full_name || 'Westrel User',
        userId: session.user.id,
      });

      if (result?.redirected) return;
      setCheckoutError(
        result?.error || 'Cashfree checkout will run automatically once deployed on Cloudflare Pages.'
      );
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to start checkout right now.');
    } finally {
      setProcessingMethod(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-14 sm:px-6">
      <div className="text-center">
        {hasProfile ? (
          <>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
              {answers.name ? `${answers.name}, we found ` : 'We found '}
              <span className="font-mono text-live">
                {matches.length ? matches.length.toLocaleString() : '—'}
              </span>{' '}
              live FAANG, Quant &amp; IB openings matching your track.
            </h1>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full border border-zinc-700 bg-surface px-3 py-1 text-xs text-[#E4E4E7]">
                {trackLabel}
              </span>
              {answers.level && (
                <span className="rounded-full border border-zinc-700 bg-surface px-3 py-1 text-xs text-[#E4E4E7]">
                  {answers.level}
                </span>
              )}
              {(answers.customLocation || answers.location) && (
                <span className="rounded-full border border-zinc-700 bg-surface px-3 py-1 text-xs text-[#E4E4E7]">
                  {answers.customLocation || answers.location}
                </span>
              )}
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
              Unlock full access to{' '}
              <span className="font-mono text-live">
                {matches.length ? matches.length.toLocaleString() : '—'}
              </span>{' '}
              live FAANG, Quant &amp; IB openings.
            </h1>

            <p className="mt-4 text-sm text-muted">
              Choose a plan below for direct firm portal links.{' '}
              <Link to="/elite/start" className="text-ink underline underline-offset-4 hover:opacity-80">
                Take the 4-step elite match quiz
              </Link>{' '}
              for personalized matches first.
            </p>
          </>
        )}
      </div>

      <section className="mt-10 space-y-3">
        {previewJobs.map((job) => (
          <EliteJobCard key={job.id} job={job} interactive={false} />
        ))}
      </section>

      <section className="relative mt-3">
        <div className="space-y-3">
          {blurredJobs.map((job) => (
            <EliteJobCard key={job.id} job={job} blurred />
          ))}
        </div>

        <div className="relative z-10 mt-[-120px] rounded-xl border border-zinc-600/80 bg-surface/95 p-6 shadow-2xl shadow-black/75 backdrop-blur-md sm:p-8">
          <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="inline-flex items-center gap-2 text-xl font-semibold text-ink">
                <Lock className="h-4 w-4 text-[#D4D4D8]" />
                Unlock all {matches.length || ''} direct elite openings
              </h2>
              <p className="mt-1 text-sm text-muted">
                Get rolling-admissions speed straight to official firm portals.
              </p>
            </div>
            <Link
              to={isSignedIn ? '/elite/jobs' : '/login?next=%2Felite%2Fjobs'}
              className="font-mono text-xs text-muted underline underline-offset-4 hover:text-ink"
            >
              Preview board
            </Link>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {isSignedIn ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-live/25 bg-live/[0.06] px-3 py-2 text-xs text-ink">
                <ShieldCheck className="h-4 w-4 shrink-0 text-live" />
                <span className="truncate">
                  Verified: <strong>{email}</strong>
                </span>
              </div>
            ) : (
              <div className="text-xs text-muted">
                Account creation &amp; email verification is required before checkout or board preview.
              </div>
            )}
            <div className="flex items-center gap-1.5">
              {['USD', 'INR'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setCurrency(code);
                    setCheckoutError(null);
                  }}
                  className={`rounded-full px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] transition-colors ${
                    currency === code
                      ? 'border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#E5C76B]'
                      : 'border border-transparent text-faint hover:text-muted'
                  }`}
                >
                  {code === 'INR' ? '₹ INR (India)' : '$ USD (Global)'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {ELITE_PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlan(plan.id);
                    setCheckoutError(null);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#D4AF37]/70 bg-canvas'
                      : 'border-zinc-800 bg-canvas/50 hover:border-zinc-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">{plan.name}</span>
                      {plan.badge && (
                        <span className="hr-elite-pill text-[9.5px]">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-semibold text-ink">
                        {plan.prices[currency] || plan.prices.USD}
                      </span>
                      <span className="text-xs text-muted">{plan.interval}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{plan.subtitle}</p>
                    {plan.bonus && (
                      <div className="mt-3 inline-flex items-center gap-1 rounded border border-live/30 bg-live/10 px-2 py-0.5 font-mono text-[10px] text-live">
                        <Sparkles className="h-3 w-3" />
                        {plan.bonus}
                      </div>
                    )}
                    <ul className="mt-4 space-y-2 text-xs text-muted">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-live" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </button>
              );
            })}
          </div>

          <div className={`mt-6 ${import.meta.env.DEV && isSignedIn ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2' : ''}`}>
            {isSignedIn ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(processingMethod)}
                  onClick={() => handleCheckout('Cashfree')}
                  className="hr-btn-gold w-full justify-center py-3 font-semibold"
                >
                  {processingMethod === 'Cashfree' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Opening Cashfree…</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      <span>Continue to Pay · {activePrice}</span>
                    </>
                  )}
                </button>
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    disabled={Boolean(processingMethod)}
                    onClick={() => {
                      try {
                        localStorage.setItem(
                          'hiddenroles_elite_demo_access',
                          JSON.stringify({
                            userId: session.user.id,
                            plan: activePlan.id,
                            planName: activePlan.name,
                            price: activePrice,
                            devPreview: true,
                          })
                        );
                      } catch {}
                      navigate('/elite/jobs?preview=1');
                    }}
                    className="hr-btn-secondary w-full justify-center border-zinc-700 py-3"
                  >
                    Preview Elite board (Dev)
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
                }
                className="hr-btn-gold w-full justify-center py-3 font-semibold"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Sign in &amp; verify email to continue</span>
              </button>
            )}
          </div>

          {checkoutError && (
            <div className="mt-3 rounded-lg border border-red-500/25 bg-red-500/[0.06] px-4 py-2.5 text-xs text-red-300">
              {checkoutError}
            </div>
          )}

          <p className="mt-4 text-center font-mono text-[11px] text-faint">
            Secured by Cashfree Payments · {currency === 'INR' ? 'UPI, RuPay & cards supported' : 'International cards supported'} · Cancel anytime.
          </p>

          <div className="mt-4 text-center">
            <Link
              to="/unlock"
              className="text-xs text-muted transition-colors hover:text-ink"
            >
              Only looking for standard tech roles? View standard plan ({currency === 'INR' ? '₹499/mo' : '$19.99/mo'}) →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
