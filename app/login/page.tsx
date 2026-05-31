'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Turnstile from 'react-turnstile';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // S6: Honeypot
  const [honeypot, setHoneypot] = useState('');

  // S6: Turnstile (signup only)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';
  const hasTurnstile = turnstileSiteKey.length > 0;

  // S6: Password strength
  const passwordValid = password.length >= 8;

  const throttleRef = useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);

    // Honeypot check
    if (honeypot) return;

    // Turnstile check (signup only, if configured)
    if (mode === 'signup' && hasTurnstile && !turnstileToken) {
      setErr('Please complete the security check.');
      return;
    }

    // Throttle check
    if (throttleRef.current) {
      setErr('Please wait a moment before trying again.');
      return;
    }
    throttleRef.current = true;

    setBusy(true);
    try {
      const supabase = createClient();
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg('Account created! You can now sign in.');
        setMode('signin');
        setPassword('');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace('/ledger');
        router.refresh();
      }
    } catch (e) {
      setTurnstileToken(null);
      setErr(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      throttleRef.current = false;
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="paper-sheet w-full max-w-[400px] rounded-[22px] px-8 py-10">
        <div className="text-center">
          <span className="font-display text-[34px] font-medium italic leading-none text-ink">
            <em className="not-italic text-accent-ink">L</em>edger
          </span>
          <p className="mt-3 text-[13px] text-muted">
            Your private ledger. Every number is real.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-3">
          {/* Honeypot */}
          <div className="pointer-events-none absolute opacity-0" aria-hidden="true">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Email
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Password
            </span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>

          {mode === 'signup' && !passwordValid && (
            <div className="text-[12px] text-red-600">
              Password must be at least 8 characters.
            </div>
          )}

          {/* Turnstile (signup only) */}
          {mode === 'signup' && hasTurnstile && (
            <div className="flex justify-center">
              <Turnstile
                sitekey={turnstileSiteKey}
                onVerify={(token) => setTurnstileToken(token)}
              />
            </div>
          )}

          {err && (
            <div className="rounded-[9px] border border-red-300 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {err}
            </div>
          )}
          {msg && (
            <div className="rounded-[9px] border border-green-300 bg-green-50 px-3 py-2 text-[12px] text-green-700">
              {msg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || throttleRef.current || (mode === 'signup' && !passwordValid)}
            className="w-full rounded-full bg-accent px-4 py-3 text-[13px] font-semibold text-white transition hover:bg-accent-ink disabled:opacity-60"
          >
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <button
          onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setErr(null);
            setMsg(null);
            setTurnstileToken(null);
            setPassword('');
          }}
          className="mt-5 w-full text-center text-[12px] text-muted transition hover:text-accent-ink"
        >
          {mode === 'signin' ? "No account yet? Create one" : 'Have an account? Sign in'}
        </button>
      </div>
    </main>
  );
}
