'use client';

import type { TraceRunResult } from '@/types/chronotrace';

interface TokenGaugeStripProps {
  result: TraceRunResult;
}

export function TokenGaugeStrip({ result }: TokenGaugeStripProps) {
  const { packedStats, usage, mode } = result;
  const pct = Math.min(100, Math.max(2, (packedStats.estimatedTokens / packedStats.maxTokens) * 100));
  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <section className="surface-panel p-5" aria-label="SubQ Savant 4M telemetry">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
        <div className="flex items-center gap-4 md:col-span-5">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
              <circle
                cx="44"
                cy="44"
                r="36"
                fill="none"
                stroke="rgba(148, 174, 214, 0.16)"
                strokeWidth="6"
              />
              <circle
                cx="44"
                cy="44"
                r="36"
                fill="none"
                stroke="#e2b441"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 450ms var(--ease-out-expo)' }}
              />
            </svg>
            <div className="absolute text-center tabular-nums">
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                <span className="font-mono">{(packedStats.estimatedTokens / 1000).toFixed(1)}</span>K
              </div>
              <div className="font-mono text-xs text-[var(--ink-muted)]">/ 3.5M</div>
            </div>
          </div>

          <div className="min-w-0">
            <span
              className={`inline-block rounded-[6px] px-2.5 py-0.5 text-xs font-medium ${
                mode === 'live-subq' ? 'badge-green' : 'badge-amber'
              }`}
            >
              {mode === 'live-subq' ? 'Live SubQ API' : 'Cached Replay'}
            </span>
            <div className="mt-1.5 text-base font-semibold text-[var(--ink-primary)]">
              {result.repoName}
            </div>
            <div className="text-xs tabular-nums text-[var(--ink-muted)]">
              {packedStats.includedFilesCount} files, {packedStats.includedCommitsCount}/
              {packedStats.totalCommitsCount} commits in 1 request
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4 md:col-span-7 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Savant input</dt>
            <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--ink-primary)]">
              {usage.inputTokens > 0 ? usage.inputTokens.toLocaleString() : 'Replay'}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">tokens ingested</dd>
          </div>

          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Cached hit</dt>
            <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--signal-green)]">
              {usage.cachedTokens.toLocaleString()}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">$0.01 / 1M</dd>
          </div>

          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Reasoning</dt>
            <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--accent-amber)]">
              {usage.reasoningTokens.toLocaleString()}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">tokens thought</dd>
          </div>

          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Cost & time</dt>
            <dd className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--ink-primary)]">
              ${usage.estimatedCostUsd.toFixed(4)}
            </dd>
            <dd className="text-xs tabular-nums text-[var(--ink-muted)]">
              {(usage.latencyMs / 1000).toFixed(2)}s
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
