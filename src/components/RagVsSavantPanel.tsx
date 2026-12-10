'use client';

import { memo } from 'react';
import { CheckCircle, Warning } from '@phosphor-icons/react';
import type { RagBaselineResult, SavantCausalAnalysis } from '@/types/chronotrace';

interface RagVsSavantPanelProps {
  rag: RagBaselineResult;
  analysis: SavantCausalAnalysis;
}

export const RagVsSavantPanel = memo(function RagVsSavantPanel({
  rag,
  analysis,
}: RagVsSavantPanelProps) {
  const ragPct = Math.round(rag.recall * 100);
  const savantCount = analysis.causalChain.length;

  return (
    <section
      aria-labelledby="rag-comparison-heading"
      className="border-b-2 border-[var(--color-rule)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-4 md:px-6">
        <h2 id="rag-comparison-heading" className="text-lg text-[var(--color-ink)]">
          Two-player recall: SubQ Savant vs. Chunked RAG
        </h2>
        <span className="text-xs font-bold tabular-nums text-[var(--color-muted)]">
          Top-<span className="font-mono">{rag.topK}</span> across{' '}
          <span className="font-mono">{rag.totalChunks}</span> shards
        </span>
      </div>

      {/* Hallmark Arcade Two-Player Comparison: Player 1 Acid vs Player 2 Ember */}
      <div className="grid grid-cols-1 divide-y-2 divide-[var(--color-rule)] lg:grid-cols-2 lg:divide-x-2 lg:divide-y-0">
        {/* Player 1: SubQ Savant 4M (Acid) */}
        <div
          className="flex min-w-0 flex-col border-t-4 p-4 md:p-6"
          style={{ borderTopColor: 'var(--color-accent-2)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-accent-2)]">
                <CheckCircle size={17} weight="bold" aria-hidden="true" />
                Player 1 · SubQ Savant 4M
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="arcade-figure text-[40px] text-[var(--color-accent-2)]">
                  {savantCount}/{savantCount}
                </span>
                <span className="text-xs font-bold text-[var(--color-ink-2)]">chain linked</span>
              </div>
            </div>
          </div>

          <p className="mt-3 max-w-[65ch] text-sm text-[var(--color-ink-2)]">
            {analysis.ragFailureDiagnosis}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {analysis.causalChain.map((n) => (
              <span
                key={`savant-${n.sha}`}
                className="inline-flex items-center gap-1.5 border-2 border-[var(--color-accent-2)] bg-[var(--diff-add-bg)] px-2.5 py-1 text-xs font-bold text-[var(--color-accent-2)]"
              >
                <code className="font-mono">{n.sha}</code>
                <span>{n.roleInChain}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Player 2: Chunked BM25 RAG (Ember / CRT-R) */}
        <div
          className="flex min-w-0 flex-col border-t-4 p-4 md:p-6"
          style={{ borderTopColor: 'var(--color-accent)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-accent)]">
                <Warning size={17} weight="bold" aria-hidden="true" />
                Player 2 · Chunked RAG
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="arcade-figure text-[40px] text-[var(--color-accent)]">
                  {ragPct}%
                </span>
                <span className="text-xs font-bold text-[var(--color-ink-2)]">recall</span>
              </div>
            </div>
          </div>

          <p className="mt-3 max-w-[65ch] text-sm text-[var(--color-ink-2)]">{rag.explanation}</p>

          {rag.missedCulpritShas.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--color-muted)]">Blind to:</span>
              {rag.missedCulpritShas.map((sha) => (
                <code
                  key={`missed-${sha}`}
                  className="border-2 border-[var(--color-crt-r)] bg-[var(--diff-del-bg)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-crt-r)]"
                >
                  {sha}
                </code>
              ))}
            </div>
          )}

          <div className="mt-4 border-t border-[var(--color-rule)] pt-3">
            <div className="mb-2 text-xs font-bold text-[var(--color-muted)]">
              Top-{rag.topK} retrieved shards
            </div>
            <div className="arcade-well divide-y divide-[var(--color-rule)]">
              {rag.matches.slice(0, 3).map((m) => (
                <div
                  key={m.id}
                  className="flex min-w-0 items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <span className="min-w-0 flex-1 break-words font-mono text-[var(--color-ink)]">
                    {m.sourceRef}
                  </span>
                  <span className="shrink-0 font-mono font-bold tabular-nums text-[var(--color-accent)]">
                    {m.score}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
