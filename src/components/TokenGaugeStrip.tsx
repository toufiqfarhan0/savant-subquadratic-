'use client';

import { motion } from 'motion/react';
import type { TraceRunResult } from '@/types/chronotrace';

interface TokenGaugeStripProps {
  result: TraceRunResult;
}

export function TokenGaugeStrip({ result }: TokenGaugeStripProps) {
  const { packedStats, usage, mode } = result;
  const pct = Math.min(100, Math.max(3, (packedStats.estimatedTokens / packedStats.maxTokens) * 100));

  return (
    <section className="surface-panel p-5" aria-label="SubQ Savant 4M telemetry">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
        <div className="min-w-0 md:col-span-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-block rounded-[5px] px-2.5 py-0.5 text-xs font-medium ${
                mode === 'live-subq' ? 'badge-green-outline' : 'badge-amber'
              }`}
            >
              {mode === 'live-subq' ? 'Live SubQ API' : 'Cached Replay'}
            </span>
            <span className="text-xs tabular-nums text-[var(--ink-secondary)]">
              <span className="font-mono font-medium">
                {(packedStats.estimatedTokens / 1000).toFixed(1)}K / 3.5M
              </span>{' '}
              window
            </span>
          </div>

          <div className="mt-2 text-base font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
            {result.repoName}
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-inset)]">
            <motion.div
              className="h-full w-full origin-left rounded-full bg-[var(--accent-primary)]"
              initial={false}
              animate={{ scaleX: pct / 100 }}
              transition={{ type: 'spring', duration: 0.45, bounce: 0 }}
            />
          </div>

          <div className="mt-1.5 text-xs tabular-nums text-[var(--ink-muted)]">
            {packedStats.includedFilesCount} files, {packedStats.includedCommitsCount}/
            {packedStats.totalCommitsCount} commits packed in one request
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4 md:col-span-7 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Savant input</dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--ink-primary)]">
              {usage.inputTokens > 0 ? usage.inputTokens.toLocaleString() : 'Replay'}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">tokens ingested</dd>
          </div>

          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Cached hit</dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--signal-green)]">
              {usage.cachedTokens.toLocaleString()}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">$0.01 / 1M</dd>
          </div>

          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Reasoning</dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--accent-primary)]">
              {usage.reasoningTokens.toLocaleString()}
            </dd>
            <dd className="text-xs text-[var(--ink-muted)]">tokens thought</dd>
          </div>

          <div>
            <dt className="text-xs text-[var(--ink-muted)]">Cost & latency</dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--ink-primary)]">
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
