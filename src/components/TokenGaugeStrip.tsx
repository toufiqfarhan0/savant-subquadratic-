'use client';

import { memo } from 'react';
import type { TraceRunResult } from '@/types/chronotrace';

interface TokenGaugeStripProps {
  result: TraceRunResult;
}

export const TokenGaugeStrip = memo(function TokenGaugeStrip({ result }: TokenGaugeStripProps) {
  const { packedStats, usage, mode } = result;
  const packedK = `${(packedStats.estimatedTokens / 1000).toFixed(1)}K`;
  const inputDisplay = usage.inputTokens > 0 ? `${(usage.inputTokens / 1000).toFixed(1)}K` : 'DEMO';
  const reasonDisplay =
    usage.reasoningTokens > 0 ? `${(usage.reasoningTokens / 1000).toFixed(1)}K` : '0';
  const latencyDisplay = `${(usage.latencyMs / 1000).toFixed(2)}s`;

  return (
    <section
      aria-label="Savant 4M score strip"
      className="crt border-b-2 border-[var(--color-rule)] bg-[var(--color-paper-2)]"
    >
      {/* Top 4-column Silkscreen Score Line (strictly >=40px figures, Ember/Acid alternating) */}
      <div className="grid grid-cols-1 divide-y-2 divide-[var(--color-rule)] sm:grid-cols-2 sm:divide-x-2 xl:grid-cols-4 xl:divide-y-0">
        <div className="min-w-0 p-4">
          <div className="text-xs font-bold text-[var(--color-ink-2)]">Context packed</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="arcade-figure text-[40px] text-[var(--color-accent-2)]">
              {packedK}
            </span>
            <span className="text-xs font-bold text-[var(--color-ink-2)]">/ 3.5M</span>
          </div>
          <div className="mt-1 font-mono text-xs text-[var(--color-muted)]">
            {packedStats.includedFilesCount} files · {packedStats.includedCommitsCount} commits
          </div>
        </div>

        <div className="min-w-0 p-4">
          <div className="text-xs font-bold text-[var(--color-ink-2)]">Savant ingest</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="arcade-figure text-[40px] text-[var(--color-accent)]">
              {inputDisplay}
            </span>
            <span className="text-xs font-bold text-[var(--color-ink-2)]">
              {mode === 'live-subq' ? 'LIVE' : 'CACHE'}
            </span>
          </div>
          <div className="mt-1 truncate font-mono text-xs text-[var(--color-muted)]">
            {result.repoName}
          </div>
        </div>

        <div className="min-w-0 p-4">
          <div className="text-xs font-bold text-[var(--color-ink-2)]">Reasoning depth</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="arcade-figure text-[40px] text-[var(--color-accent-2)]">
              {reasonDisplay}
            </span>
            <span className="text-xs font-bold text-[var(--color-ink-2)]">tok</span>
          </div>
          <div className="mt-1 font-mono text-xs text-[var(--color-muted)]">
            cached {usage.cachedTokens.toLocaleString()}
          </div>
        </div>

        <div className="min-w-0 p-4">
          <div className="text-xs font-bold text-[var(--color-ink-2)]">Run latency</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="arcade-figure text-[40px] text-[var(--color-accent)]">
              {latencyDisplay}
            </span>
            <span className="text-xs font-bold text-[var(--color-ink-2)]">
              ${usage.estimatedCostUsd.toFixed(4)}
            </span>
          </div>
          <div className="mt-1 font-mono text-xs text-[var(--color-muted)]">
            1 single-shot call
          </div>
        </div>
      </div>
    </section>
  );
});
