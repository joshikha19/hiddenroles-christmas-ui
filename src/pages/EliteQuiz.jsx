import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, Loader2 } from 'lucide-react';
import { ELITE_LEVELS, ELITE_LOCATIONS, ELITE_TRACKS } from '../lib/jobs.js';

const TOTAL_STEPS = 4;

export default function EliteQuiz() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [scanning, setScanning] = useState(false);
  const [answers, setAnswers] = useState({
    name: '',
    track: '',
    level: '',
    location: '',
    customLocation: '',
  });

  useEffect(() => {
    const prev = document.title;
    document.title = 'HiddenRoles Elite — Match Your Target Firms';
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    if (!scanning) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (answers.name.trim()) params.set('name', answers.name.trim());
      if (answers.track) params.set('track', answers.track);
      if (answers.level) params.set('level', answers.level);
      if (answers.location) params.set('location', answers.location);
      if (answers.customLocation.trim()) params.set('city', answers.customLocation.trim());
      navigate(`/elite/unlock?${params.toString()}`, { state: { answers } });
    }, 1500);
    return () => clearTimeout(timer);
  }, [scanning, answers, navigate]);

  const progressPct = scanning ? 100 : (step / TOTAL_STEPS) * 100;

  const selectAndAdvance = (field, value) => {
    setAnswers((prev) => ({ ...prev, [field]: value }));
    if (step < TOTAL_STEPS) {
      setTimeout(() => setStep((s) => s + 1), 160);
    } else {
      setTimeout(() => setScanning(true), 180);
    }
  };

  if (scanning) {
    const firstName = answers.name.trim() || 'you';
    const trackLabel = ELITE_TRACKS.find((t) => t.id === answers.track)?.short || 'Elite';
    return (
      <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-lg items-center justify-center px-5">
        <div className="w-full rounded-xl border border-zinc-700 bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-zinc-700 bg-canvas">
            <Loader2 className="h-5 w-5 animate-spin text-live" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-ink">
            Checking direct firm portals for {firstName}…
          </h1>
          <p className="mt-2 font-mono text-xs text-muted">
            {trackLabel} · {answers.level || 'All levels'} ·{' '}
            {answers.customLocation.trim() || answers.location || 'Global'}
          </p>
          <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-canvas">
            <div className="h-full w-full animate-pulse bg-[#E4E4E7]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-lg items-center justify-center px-5 py-12">
      <div className="w-full overflow-hidden rounded-xl border border-zinc-800 bg-surface">
        <div className="h-1 w-full bg-canvas">
          <div
            className="h-full bg-[#E4E4E7] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-ink"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            ) : (
              <span />
            )}
            <span className="font-mono text-[11px] text-faint">
              Step {step} of {TOTAL_STEPS}
            </span>
          </div>

          {step === 1 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!answers.name.trim()) return;
                setStep(2);
              }}
            >
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                First, what should we call you?
              </h1>
              <p className="mt-2 text-sm text-muted">
                We&apos;ll tailor your direct firm openings feed.
              </p>
              <input
                type="text"
                autoFocus
                value={answers.name}
                onChange={(e) => setAnswers((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your first name"
                className="mt-6 w-full rounded-lg border border-zinc-800 bg-canvas px-4 py-3 text-sm text-ink placeholder:text-faint focus:border-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!answers.name.trim()}
                className="hr-btn-primary mt-5 w-full py-3"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {step === 2 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                Which track are you aiming for?
              </h1>
              <p className="mt-2 text-sm text-muted">Tap one to continue.</p>
              <div className="mt-6 space-y-2.5">
                {ELITE_TRACKS.map((track) => {
                  const selected = answers.track === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => selectAndAdvance('track', track.id)}
                      className={`w-full rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                        selected
                          ? 'border-[#E4E4E7] bg-white/[0.08] text-ink'
                          : 'border-zinc-800 bg-canvas text-ink/90 hover:border-zinc-600'
                      }`}
                    >
                      {track.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                What&apos;s your target level?
              </h1>
              <p className="mt-2 text-sm text-muted">Tap one to continue.</p>
              <div className="mt-6 space-y-2.5">
                {ELITE_LEVELS.map((lvl) => {
                  const selected = answers.level === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => selectAndAdvance('level', lvl)}
                      className={`w-full rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                        selected
                          ? 'border-[#E4E4E7] bg-white/[0.08] text-ink'
                          : 'border-zinc-800 bg-canvas text-ink/90 hover:border-zinc-600'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                Preferred location?
              </h1>
              <p className="mt-2 text-sm text-muted">Choose a major hub or enter a city.</p>
              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ELITE_LOCATIONS.map((loc) => {
                  const selected = answers.location === loc;
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, location: loc }))}
                      className={`rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        selected
                          ? 'border-[#E4E4E7] bg-white/[0.08] text-ink'
                          : 'border-zinc-800 bg-canvas text-ink/90 hover:border-zinc-600'
                      }`}
                    >
                      {loc}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={answers.customLocation}
                onChange={(e) => setAnswers((p) => ({ ...p, customLocation: e.target.value }))}
                placeholder="Or type a custom city (optional)"
                className="mt-4 w-full rounded-lg border border-zinc-800 bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-faint focus:border-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={!answers.location && !answers.customLocation.trim()}
                onClick={() => setScanning(true)}
                className="hr-btn-primary mt-5 w-full py-3"
              >
                <span>See matching roles</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
