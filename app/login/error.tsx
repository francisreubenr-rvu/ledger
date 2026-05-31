'use client';

export default function LoginError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="paper-sheet w-full max-w-[460px] rounded-[22px] px-8 py-10 text-center">
        <span className="font-display text-[34px] font-medium italic leading-none text-ink">
          <em className="not-italic text-accent-ink">L</em>edger
        </span>

        <h1 className="mt-6 text-[17px] font-semibold text-ink">
          We couldn&apos;t load the sign-in page
        </h1>

        <p className="mt-2 text-[13px] text-muted">
          {error.message || 'An unexpected error occurred while loading the sign-in page.'}
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-full bg-accent px-5 py-2.5 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink"
          >
            Try again
          </button>
          <a
            href="/"
            className="rounded-full border border-[var(--border)] bg-surface2 px-5 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink"
          >
            Go home
          </a>
        </div>
      </div>
    </main>
  );
}
