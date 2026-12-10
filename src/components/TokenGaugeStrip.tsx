'use client';

import { memo } from 'react';
import type { TraceRunResult } from '@/types/chronotrace';

interface TokenGaugeStripProps {
  result: TraceRunResult;
}

export const TokenGaugeStrip = memo(function TokenGaugeStrip({ result }: TokenGaugeStripProps) {
  const { packedStats, usage } = result;
  const packedK = `${(packedStats.estimatedTokens / 1000).toFixed(1)}K`;
  const capM = `${(packedStats.maxTokens / 1_000_000).toFixed(1)}M`;
  const inputDisplay =
    usage.inputTokens >= 1000
      ? `${(usage.inputTokens / 1000).toFixed(1)}K`
      : usage.inputTokens.toLocaleString();
  const reasonDisplay =
    usage.reasoningTokens >= 1000
      ? `${(usage.reasoningTokens / 1000).toFixed(1)}K`
      : usage.reasoningTokens.toLocaleString();
  const latencyDisplay = `${(usage.latencyMs / 1000).toFixed(2)}s`;

  return (
    <section
      aria-label="Savant 4M telemetry summary"
      className="border-b border-[var(--color-rule)] bg-[var(--color-cotton)]"
    >
      <div className="grid grid-cols-1 divide-y divide-[var(--color-rule)] sm:grid-cols-2 sm:divide-x xl:grid-cols-4 xl:divide-y-0">
        <div className="min-w-0 p-5">
          <div className="text-[13px] font-medium text-[var(--color-muted)]">Context packed</div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="fig text-[30px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-print)]">
              {packedK}
            </span>
            <span className="text-[13px] font-medium text-[var(--color-muted)]">
              of {capM} cap
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3 font-mono text-[12px] text-[var(--color-muted)]">
            <span>{packedStats.includedFilesCount} files</span>
            <span>{packedStats.includedCommitsCount} commits</span>
          </div>
        </div>

        <div className="min-w-0 p-5">
          <div className="text-[13px] font-medium text-[var(--color-muted)]">Savant ingest</div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="fig text-[30px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-print)]">
              {inputDisplay}
            </span>
            <span className="text-[13px] font-medium text-[var(--color-paid)]">Live</span>
          </div>
          <div className="mt-2 truncate font-mono text-[12px] text-[var(--color-muted)]">
            {result.repoName}
          </div>
        </div>

        <div className="min-w-0 p-5">
          <div className="text-[13px] font-medium text-[var(--color-muted)]">Reasoning depth</div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="fig text-[30px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-print)]">
              {reasonDisplay}
            </span>
            <span className="text-[13px] font-medium text-[var(--color-muted)]">tokens</span>
          </div>
          <div className="mt-2 font-mono text-[12px] text-[var(--color-muted)]">
            cached {usage.cachedTokens.toLocaleString()}
          </div>
        </div>

        <div className="min-w-0 p-5">
          <div className="text-[13px] font-medium text-[var(--color-muted)]">Run latency</div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="fig text-[30px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-print)]">
              {latencyDisplay}
            </span>
            <span className="fig text-[13px] font-medium text-[var(--color-muted)]">
              ${usage.estimatedCostUsd.toFixed(4)}
            </span>
          </div>
          <div className="mt-2 truncate font-mono text-[12px] text-[var(--color-muted)]">
            {result.responseId}
          </div>
        </div>
      </div>
    </section>
  );
});
