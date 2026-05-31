'use client';

import { useState, useTransition } from 'react';
import { Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { UserPreferences } from '@/types';
import { saveUserPreferences } from './actions';
import { toast } from 'sonner';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD'] as const;
const DATE_FORMATS = [
  { value: 'DD/MM/YYYY', label: '31/12/2025' },
  { value: 'MM/DD/YYYY', label: '12/31/2025' },
  { value: 'YYYY-MM-DD', label: '2025-12-31' },
] as const;
const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const;
const VIEWS = [
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'all', label: 'All' },
] as const;

export function SettingsForm({ initial }: { initial: UserPreferences }) {
  const [prefs, setPrefs] = useState<UserPreferences>(initial);
  const [pending, start] = useTransition();

  function update<K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) {
    setPrefs((p) => ({ ...p, [key]: value }));
  }

  function save() {
    start(async () => {
      try {
        await saveUserPreferences(prefs);
        toast.success('Preferences saved');

        // Sync theme immediately
        if (typeof window !== 'undefined') {
          const theme = prefs.theme;
          if (theme === 'system') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.dataset.theme = prefersDark ? 'dark' : 'light';
            try { localStorage.removeItem('theme'); } catch { /* noop */ }
          } else {
            document.documentElement.dataset.theme = theme;
            try { localStorage.setItem('theme', theme); } catch { /* noop */ }
          }
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Save failed';
        toast.error(msg);
      }
    });
  }

  return (
    <div className="paper-sheet rounded-[22px] px-6 py-6 space-y-6">
      {/* Currency */}
      <Field label="Currency">
        <select
          value={prefs.currency}
          onChange={(e) => update('currency', e.target.value)}
          className={inputCls}
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Field>

      {/* Date format */}
      <Field label="Date format">
        <select
          value={prefs.date_format}
          onChange={(e) => update('date_format', e.target.value as UserPreferences['date_format'])}
          className={inputCls}
        >
          {DATE_FORMATS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </Field>

      {/* Theme */}
      <Field label="Theme">
        <select
          value={prefs.theme}
          onChange={(e) => update('theme', e.target.value as UserPreferences['theme'])}
          className={inputCls}
        >
          {THEMES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </Field>

      {/* Default view */}
      <Field label="Default view">
        <select
          value={prefs.default_view}
          onChange={(e) => update('default_view', e.target.value as UserPreferences['default_view'])}
          className={inputCls}
        >
          {VIEWS.map((v) => (
            <option key={v.value} value={v.value}>{v.label}</option>
          ))}
        </select>
      </Field>

      {/* First day of month */}
      <Field label="First day of month">
        <select
          value={prefs.first_day_of_month}
          onChange={(e) => update('first_day_of_month', Number(e.target.value))}
          className={inputCls}
        >
          {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </Field>

      {/* Page size */}
      <Field label="Page size">
        <select
          value={prefs.page_size}
          onChange={(e) => update('page_size', Number(e.target.value))}
          className={inputCls}
        >
          {[20, 50, 100].map((s) => (
            <option key={s} value={s}>{s} per page</option>
          ))}
        </select>
      </Field>

      {/* ── Notifications ── */}
      <div className="border-t border-[var(--border2)] pt-5">
        <div className="mb-3.5 font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
          Notifications
        </div>

        <ToggleField
          label="Email digest"
          description="Receive a daily email with a spending summary"
          checked={prefs.email_digest}
          onChange={(v) => update('email_digest', v)}
        />

        <ToggleField
          label="Weekly summary"
          description="Get a weekly breakdown of income and expenses"
          checked={prefs.weekly_summary}
          onChange={(v) => update('weekly_summary', v)}
        />

        <ToggleField
          label="Low balance alert"
          description="Warn when your balance drops below a threshold"
          checked={prefs.low_balance_alert}
          onChange={(v) => {
            update('low_balance_alert', v);
            // Enable a sensible default threshold when toggled on
            if (v && prefs.low_balance_threshold <= 0) {
              update('low_balance_threshold', 1000);
            }
          }}
        />

        {prefs.low_balance_alert && (
          <label className="ml-7 mt-2 block">
            <span className="mb-1 block text-[11px] text-muted">Threshold (₹)</span>
            <input
              type="number"
              min={0}
              step={100}
              value={prefs.low_balance_threshold}
              onChange={(e) => update('low_balance_threshold', Number(e.target.value))}
              className={inputCls}
            />
          </label>
        )}
      </div>

      <div className="flex gap-2 pt-2">
        <Link
          href="/ledger"
          className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-4 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink"
        >
          <ArrowLeft size={14} />
          Back
        </Link>
        <button
          onClick={save}
          disabled={pending}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60"
        >
          <Save size={14} />
          {pending ? 'Saving…' : 'Save preferences'}
        </button>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="mb-3 flex cursor-pointer items-start gap-3 last:mb-0">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-accent' : 'bg-surface3'
        }`}
      >
        <span
          className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-0.5'
          }`}
        />
      </button>
      <div>
        <div className="text-[13px] font-medium text-ink">{label}</div>
        <div className="mt-0.5 text-[11px] text-muted">{description}</div>
      </div>
    </label>
  );
}
