import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, Loader2 } from 'lucide-react';
import {
  EXPERIENCE_LEVELS,
  HUNT_DURATIONS,
  ROLE_CATEGORIES,
  US_LOCATIONS,
} from '../lib/jobs.js';

const TOTAL_STEPS = 5;

export default function Quiz() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [scanning, setScanning] = useState(false);
  const [answers, setAnswers] = useState({
    name: '',
    role: '',
    experience: '',
    location: '',
    customLocation: '',
    duration: '',
  });

  const progressPct = scanning ? 100 : (step / TOTAL_STEPS) * 100;

  useEffect(() => {
    if (!scanning) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (answers.name.trim()) params.set('name', answers.name.trim());
      if (answers.role) params.set('role', answers.role);
      if (answers.experience) params.set('experience', answers.experience);
      if (answers.location) params.set('location', answers.location);
      if (answers.customLocation.trim()) params.set('city', answers.customLocation.trim());
      if (answers.duration) params.set('duration', answers.duration);

      navigate(`/unlock?${params.toString()}`, { state: { answers } });
    }, 1500);
    return () => clearTimeout(timer);
  }, [scanning, answers, navigate]);

  const goBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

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
    return (
      <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-lg items-center justify-center px-5">
        <div className="hr-card w-full p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-line bg-canvas">
            <Loader2 className="h-5 w-5 animate-spin text-live" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-ink">
            Scanning direct career pages for {firstName}…
          </h1>
          <p className="mt-2 font-mono text-xs text-muted">
            {answers.role || 'US roles'} · {answers.experience || 'All levels'} ·{' '}
            {answers.customLocation.trim() || answers.location || 'United States'}
          </p>
          <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-canvas">
            <div className="h-full w-full animate-pulse bg-ink" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-lg items-center justify-center px-5 py-12">
      <div className="hr-card w-full overflow-hidden">
        {/* Top Progress Bar */}
        <div className="h-1 w-full bg-canvas">
          <div
            className="h-full bg-ink transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={goBack}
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

          {/* Step 1: First Name */}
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
                We&apos;ll personalize your direct US openings feed.
              </p>
              <input
                type="text"
                autoFocus
                value={answers.name}
                onChange={(e) => setAnswers((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your first name"
                className="mt-6 w-full rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-faint focus:border-line-hover focus:outline-none"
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

          {/* Step 2: Target Role */}
          {step === 2 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                Which roles are you targeting?
              </h1>
              <p className="mt-2 text-sm text-muted">Tap one to continue.</p>
              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ROLE_CATEGORIES.map((role) => {
                  const selected = answers.role === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => selectAndAdvance('role', role)}
                      className={`rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors ${
                        selected
                          ? 'border-ink bg-white/[0.08] text-ink'
                          : 'border-line bg-canvas text-ink/90 hover:border-line-hover hover:bg-white/[0.03]'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Experience Level */}
          {step === 3 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                What&apos;s your experience level?
              </h1>
              <p className="mt-2 text-sm text-muted">Helps us surface matching openings.</p>
              <div className="mt-6 space-y-2.5">
                {EXPERIENCE_LEVELS.map((level) => {
                  const selected = answers.experience === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => selectAndAdvance('experience', level)}
                      className={`w-full rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                        selected
                          ? 'border-ink bg-white/[0.08] text-ink'
                          : 'border-line bg-canvas text-ink/90 hover:border-line-hover hover:bg-white/[0.03]'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: US Location & Work Preference */}
          {step === 4 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                Where do you want to work?
              </h1>
              <p className="mt-2 text-sm text-muted">Choose a US hub or enter a city/state.</p>
              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {US_LOCATIONS.map((loc) => {
                  const selected = answers.location === loc;
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, location: loc }))}
                      className={`rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        selected
                          ? 'border-ink bg-white/[0.08] text-ink'
                          : 'border-line bg-canvas text-ink/90 hover:border-line-hover hover:bg-white/[0.03]'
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
                placeholder="Or type a custom city / state (optional)"
                className="mt-4 w-full rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-faint focus:border-line-hover focus:outline-none"
              />
              <button
                type="button"
                disabled={!answers.location && !answers.customLocation.trim()}
                onClick={() => setStep(5)}
                className="hr-btn-primary mt-5 w-full py-3"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 5: Job Hunt Duration (Emotional Hook) */}
          {step === 5 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                How long have you been job hunting?
              </h1>
              <p className="mt-2 text-sm text-muted">
                Applying early on direct career pages changes your response rate.
              </p>
              <div className="mt-6 space-y-2.5">
                {HUNT_DURATIONS.map((duration) => {
                  const selected = answers.duration === duration;
                  return (
                    <button
                      key={duration}
                      type="button"
                      onClick={() => selectAndAdvance('duration', duration)}
                      className={`w-full rounded-lg border px-4 py-3.5 text-left text-sm font-medium transition-colors ${
                        selected
                          ? 'border-ink bg-white/[0.08] text-ink'
                          : 'border-line bg-canvas text-ink/90 hover:border-line-hover hover:bg-white/[0.03]'
                      }`}
                    >
                      {duration}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
