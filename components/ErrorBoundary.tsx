'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional custom fallback UI. When omitted, a default paper-sheet card is shown. */
  fallback?: ReactNode;
  /** Title shown in the default fallback card. */
  title?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * A React error boundary implemented as a class component (the only React API
 * that supports error boundaries). Catches rendering errors in its children
 * tree and shows a contextual fallback UI instead of letting the error cascade
 * up and crash the parent.
 *
 * Usage:
 * ```tsx
 * <ErrorBoundary title="Widget failed">
 *   <FragileChart />
 * </ErrorBoundary>
 * ```
 *
 * The "Try again" button resets the internal state so React re-renders
 * the children. For route-level recovery, use Next.js `error.tsx` files.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error.message, info.componentStack);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="paper-sheet rounded-[22px] px-6 py-6">
          <div className="font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            {this.props.title || 'Something went wrong'}
          </div>
          <p className="mt-2 text-[12px] text-muted2">
            {this.state.error.message || 'An unexpected error occurred.'}
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-4 rounded-full bg-accent px-4 py-2 text-[12px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
