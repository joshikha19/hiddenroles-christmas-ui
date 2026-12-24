import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CreditCard, Loader2, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import JobCard from '../components/JobCard.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { AUTH_CHANGE_EVENT, getStoredSession, isSignedInSession } from '../lib/auth.js';
import { fetchJobsFeed, filterQuizMatches, pickFeaturedJobs } from '../lib/jobs.js';
import { detectCurrency, startCashfreeCheckout } from '../lib/payments.js';

const PLANS = [
  {
    id: 'weekly_sprint',
    name: '1-Week Sprint',
    prices: { USD: '$9.99', INR: '₹199' },
    interval: '/ week',
    subtitle: 'Full direct-employer access while you sprint on applications.',
    features: ['All live global direct-employer roles', 'Instant freshness alerts', 'Unlimited direct apply links'],
  },
  {
    id: 'monthly_pro',
    name: '1-Month Pro',
    prices: { USD: '$19.99', INR: '₹499' },
    interval: '/ month',
    subtitle: 'Best pace for an active job search. Cancel anytime.',
    features: ['Everything in 1-Week Sprint', 'Daily fresh career-page scans', 'Smart role & city filters'],
  },
  {
    id: 'lifetime_pass',
    name: 'Lifetime Pass',
    prices: { USD: '$49', INR: '₹1,999' },
    interval: 'one-time',
    badge: 'Most Popular',
    bonus: 'Westrel CarryOn Pro included',
    subtitle: 'Pay once, keep direct-employer access forever.',
    features: [
      'Lifetime HiddenRoles access',
      'Bonus: Westrel CarryOn Pro included',
      'All future company additions',
    ],
  },
];

export default function Unlock() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isDark } = useTheme();
  const cardTheme = isDark ? 'dark' : 'light';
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
  const [selectedPlan, setSelectedPlan] = useState('monthly_pro');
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
      (fromState && (fromState.role || fromState.experience || fromState.location || fromState.customLocation)) ||
        searchParams.get('role') ||
        searchParams.get('experience') ||
        searchParams.get('location') ||
        searchParams.get('city')
    );
  }, [location.state, searchParams]);

  const answers = useMemo(() => {
    const fromState = location.state?.answers;
    return {
      name: (fromState?.name || searchParams.get('name') || '').trim(),
      role: fromState?.role || searchParams.get('role') || '',
      experience: fromState?.experience || searchParams.get('experience') || '',
      location: fromState?.location || searchParams.get('location') || '',
      customLocation: fromState?.customLocation || searchParams.get('city') || '',
      duration: fromState?.duration || searchParams.get('duration') || '',
    };
  }, [location.state, searchParams]);

  useEffect(() => {
    let active = true;
    fetchJobsFeed()
      .then(({ jobs }) => {
        if (!active) return;
        setMatches(hasProfile ? filterQuizMatches(jobs, answers) : jobs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [answers, hasProfile]);

  const unlockShowcase = useMemo(
    () => (hasProfile ? matches.slice(0, 6) : pickFeaturedJobs(matches, 6)),
    [hasProfile, matches]
  );
  const previewJobs = unlockShowcase.slice(0, 3);
  const blurredJobs = unlockShowcase.slice(3, 6);
  const activePlan = PLANS.find((p) => p.id === selectedPlan) || PLANS[1];
  const activePrice = activePlan.prices[currency] || activePlan.prices.USD;
  const displayLoc = answers.customLocation.trim() || answers.location;

  // Live Cashfree v3 checkout (falls back cleanly to simulated demo when /api/checkout isn't mounted in local Vite dev).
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

      // Local Vite dev doesn't mount Pages Functions — notify clearly
      if (result?.status === 404 || result?.status === 503) {
        setCheckoutError(
          result.error || 'Cashfree checkout will run automatically once deployed on Cloudflare Pages.'
        );
        return;
      }

      setCheckoutError(result?.error || 'Could not start Cashfree checkout.');
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to start checkout right now.');
    } finally {
      setProcessingMethod(null);
    }
  };

  const textMain = isDark ? 'text-ink' : 'text-cream-ink';
  const textMuted = isDark ? 'text-muted' : 'text-cream-muted';
  const textFaint = isDark ? 'text-faint' : 'text-cream-muted/80';
  const pillCls = isDark
    ? 'border-line bg-surface text-ink'
    : 'border-cream-line bg-white text-cream-ink shadow-sm';
  const panelCls = isDark
    ? 'border-line bg-surface/95 shadow-2xl shadow-black/70'
    : 'border-cream-line bg-white/95 shadow-[0_24px_60px_-20px_rgba(17,19,21,0.18)]';
  const inputCls = isDark
    ? 'border-line bg-canvas text-ink placeholder:text-faint focus:border-line-hover'
    : 'border-cream-line bg-cream/60 text-cream-ink placeholder:text-cream-muted/70 focus:border-cream-ink/40';
  const liveAccent = isDark ? 'text-live' : 'text-emerald-600';
  const badgePill = isDark
    ? 'border-line bg-surface text-live'
    : 'border-emerald-200 bg-emerald-50 text-emerald-700';

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-14 sm:px-6 sm:pt-18">
      {/* Headline (personalized only when quiz data exists) */}
      <div className="text-center">
        {hasProfile ? (
          <>
            <h1 className={`text-3xl font-semibold tracking-tight sm:text-5xl ${textMain}`}>
              {answers.name ? `${answers.name}, we found ` : 'We found '}
              <span className={`font-mono ${liveAccent}`}>
                {matches.length ? matches.length.toLocaleString() : '—'}
              </span>{' '}
              direct openings matching your profile.
            </h1>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {answers.role && (
                <span className={`rounded-full border px-3 py-1 text-xs ${pillCls}`}>
                  {answers.role}
                </span>
              )}
              {answers.experience && (
                <span className={`rounded-full border px-3 py-1 text-xs ${pillCls}`}>
                  {answers.experience}
                </span>
              )}
              {displayLoc && (
                <span className={`rounded-full border px-3 py-1 text-xs ${pillCls}`}>
                  {displayLoc}
                </span>
              )}
            </div>
          </>
        ) : (
          <>
            <h1 className={`mt-5 text-3xl font-semibold tracking-tight sm:text-5xl ${textMain}`}>
              Unlock full access to{' '}
              <span className={`font-mono ${liveAccent}`}>
                {matches.length ? matches.length.toLocaleString() : '—'}
              </span>{' '}
              live direct-employer openings.
            </h1>

            <p className={`mt-4 text-sm ${textMuted}`}>
              Choose a plan below to get instant direct-employer apply links.{' '}
              <Link to="/start" className={`${textMain} underline underline-offset-4 hover:opacity-80`}>
                Take the 5-step match quiz
              </Link>{' '}
              for personalized matches first.
            </p>
          </>
        )}
      </div>

      {/* Live Preview Cards */}
      <section className="mt-10 space-y-3">
        {previewJobs.map((job) => (
          <JobCard key={job.id} job={job} theme={cardTheme} interactive={false} />
        ))}
      </section>

      {/* Subtle Blurred Remaining Results + Upgrade Card */}
      <section className="relative mt-3">
        <div className="space-y-3">
          {blurredJobs.map((job) => (
            <JobCard key={job.id} job={job} theme={cardTheme} blurred />
          ))}
        </div>

        <div className={`mt-[-120px] relative z-10 rounded-2xl border p-6 backdrop-blur-md sm:p-8 ${panelCls}`}>
          <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className={`inline-flex items-center gap-2 text-xl font-semibold ${textMain}`}>
                <Lock className={`h-4 w-4 ${textMuted}`} />
                Unlock all {matches.length ? matches.length.toLocaleString() : ''} direct openings
              </h2>
              <p className={`mt-1 text-sm ${textMuted}`}>
                Apply straight on company career pages before roles get flooded.
              </p>
            </div>
            <Link
              to={isSignedIn ? '/jobs' : '/login?next=%2Fjobs'}
              className={`font-mono text-xs underline underline-offset-4 transition-colors ${textMuted} ${
                isDark ? 'hover:text-ink' : 'hover:text-cream-ink'
              }`}
            >
              Preview board
            </Link>
          </div>

          {/* Verified Account Status + Currency Toggle */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {isSignedIn ? (
              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  isDark
                    ? 'border-live/25 bg-live/[0.06] text-ink'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}
              >
                <ShieldCheck className={`h-4 w-4 shrink-0 ${liveAccent}`} />
                <span className="truncate">
                  Verified: <strong>{email}</strong>
                </span>
              </div>
            ) : (
              <div className={`text-xs ${textMuted}`}>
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
                      ? isDark
                        ? 'border border-ink/40 bg-white/10 text-ink'
                        : 'border border-cream-ink bg-cream-ink text-white'
                      : isDark
                        ? 'border border-transparent text-faint hover:text-muted'
                        : 'border border-transparent text-cream-muted hover:text-cream-ink'
                  }`}
                >
                  {code === 'INR' ? '₹ INR (India)' : '$ USD (Global)'}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Tier Auto-Region Pricing */}
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlan(plan.id);
                    setCheckoutError(null);
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? isDark
                        ? 'border-ink bg-canvas'
                        : 'border-cream-ink bg-cream/60 ring-1 ring-cream-ink'
                      : isDark
                        ? 'border-line bg-canvas/50 hover:border-line-hover'
                        : 'border-cream-line bg-white hover:border-black/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${textMain}`}>{plan.name}</span>
                      {plan.badge && (
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider ${
                            isDark
                              ? 'border-line bg-surface text-ink'
                              : 'border-cream-line bg-cream text-cream-ink'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span className={`font-mono text-2xl font-semibold ${textMain}`}>
                        {plan.prices[currency] || plan.prices.USD}
                      </span>
                      <span className={`text-xs ${textMuted}`}>{plan.interval}</span>
                    </div>
                    {plan.bonus && (
                      <div
                        className={`mt-2 inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] ${
                          isDark
                            ? 'border-live/30 bg-live/10 text-live'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" />
                        {plan.bonus}
                      </div>
                    )}
                    <ul className={`mt-3 space-y-1.5 text-xs ${textMuted}`}>
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-1.5">
                          <Check className={`mt-0.5 h-3 w-3 shrink-0 ${liveAccent}`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Payment Action (Account verification required before checkout) */}
          <div className={`mt-6 ${import.meta.env.DEV && isSignedIn ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2' : ''}`}>
            {isSignedIn ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(processingMethod)}
                  onClick={() => handleCheckout('Cashfree')}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 ${
                    isDark ? 'bg-ink text-canvas' : 'bg-cream-ink text-white'
                  }`}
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
                          'hiddenroles_demo_access',
                          JSON.stringify({
                            userId: session.user.id,
                            plan: activePlan.id,
                            planName: activePlan.name,
                            price: activePrice,
                            devPreview: true,
                          })
                        );
                      } catch {}
                      navigate('/jobs?preview=1');
                    }}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors disabled:opacity-50 ${
                      isDark
                        ? 'border-line bg-surface text-ink hover:border-line-hover'
                        : 'border-cream-line bg-white text-cream-ink hover:bg-cream'
                    }`}
                  >
                    Preview board (Dev)
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
                }
                className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-opacity hover:opacity-90 ${
                  isDark ? 'bg-ink text-canvas' : 'bg-cream-ink text-white'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Sign in &amp; verify email to continue</span>
              </button>
            )}
          </div>

          {checkoutError && (
            <div
              className={`mt-3 rounded-lg border px-4 py-2.5 text-xs ${
                isDark
                  ? 'border-red-500/25 bg-red-500/[0.06] text-red-300'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {checkoutError}
            </div>
          )}

          <p className={`mt-4 text-center font-mono text-[11px] ${textFaint}`}>
            Secured by Cashfree Payments · {currency === 'INR' ? 'UPI, RuPay & cards supported' : 'International cards supported'} · Cancel anytime.
          </p>
        </div>
      </section>
    </div>
  );
}
