import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { sendEmailOtp, verifyEmailOtp } from '../lib/auth.js';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get('next') || '/jobs';
  const nextPath = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/jobs';
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSend = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim().includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      await sendEmailOtp(email);
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Could not send code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await verifyEmailOtp(email, code);
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-md items-center justify-center px-5 py-12">
      <div className="hr-card w-full p-7">
        <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint">
          Shared Westrel Account
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          Log in to HiddenRoles
        </h1>
        <p className="mt-2 text-sm text-muted">
          Use the same email as your Westrel / CarryOn account — no password needed.
        </p>

        {step === 'email' ? (
          <form onSubmit={handleSend} className="mt-6 space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-faint focus:border-line-hover focus:outline-none"
            />
            <button type="submit" disabled={busy} className="hr-btn-primary w-full py-2.5">
              {busy ? 'Sending code…' : 'Send verification code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            <p className="text-xs text-muted">
              Enter the 6-digit code sent to <strong className="text-ink">{email}</strong>.
            </p>
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, '').slice(0, 8))}
              placeholder="123456"
              className="w-full rounded-lg border border-line bg-canvas px-4 py-2.5 font-mono text-lg tracking-[0.25em] text-ink placeholder:text-faint focus:border-line-hover focus:outline-none"
            />
            <button type="submit" disabled={busy} className="hr-btn-primary w-full py-2.5">
              {busy ? 'Verifying…' : 'Verify & continue'}
            </button>
          </form>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/25 bg-red-500/[0.06] px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
