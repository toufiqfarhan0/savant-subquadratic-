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
  const totalKnown = rag.foundCulpritShas.length + rag.missedCulpritShas.length;
  const denom = totalKnown > 0 ? totalKnown : savantCount;
  const stampLabel = savantCount > 0 && analysis.confidence >= 0.7 ? 'Settled' : 'Review';

  return (
    <section
      aria-labelledby="rag-comparison-heading"
      className="border-b border-[var(--color-rule)] bg-[var(--color-cotton)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-5 py-4 md:px-7">
        <h2
          id="rag-comparison-heading"
          className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]"
        >
          SubQ Savant vs. Chunked RAG recall
        </h2>
        <span className="fig text-[13px] text-[var(--color-muted)]">
          Top-<span className="font-mono">{rag.topK}</span> across{' '}
          <span className="font-mono">{rag.totalChunks}</span> shards
        </span>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[var(--color-rule)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* SubQ Savant 4M */}
        <div className="flex min-w-0 flex-col p-5 md:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-paid)]">
                <CheckCircle size={17} weight="regular" aria-hidden="true" />
                <span>SubQ Savant 4M (Full context)</span>
              </span>
              <div className="mt-3 flex items-baseline gap-2.5">
                <span className="fig text-[34px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-print)]">
                  {savantCount}/{denom}
                </span>
                <span className="text-[14px] font-medium text-[var(--color-muted)]">
                  commits linked
                </span>
              </div>
            </div>
            <span className="coral-stamp">{stampLabel}</span>
          </div>

          <p className="mt-4 max-w-[65ch] text-[14px] leading-[1.6] text-[var(--color-ink-2)]">
            {analysis.ragFailureDiagnosis}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {analysis.causalChain.map((n) => (
              <span
                key={`savant-${n.sha}`}
                className="stock-flat inline-flex items-center gap-2 px-3 py-1.5 text-[12px] font-medium text-[var(--color-print)]"
              >
                <code className="font-mono text-[var(--color-paid)]">{n.sha}</code>
                <span>{n.roleInChain}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Chunked BM25 RAG */}
        <div className="flex min-w-0 flex-col p-5 md:p-7">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-ink-2)]">
              <Warning size={17} weight="regular" aria-hidden="true" />
              <span>Chunked BM25 RAG (Top-K retrieval)</span>
            </span>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="fig text-[34px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-muted)]">
                {ragPct}%
              </span>
              <span className="text-[14px] font-medium text-[var(--color-muted)]">
                causal recall
              </span>
            </div>
          </div>

          <p className="mt-4 max-w-[65ch] text-[14px] leading-[1.6] text-[var(--color-ink-2)]">
            {rag.explanation}
          </p>

          {rag.missedCulpritShas.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-[var(--color-muted)]">Blind to:</span>
              {rag.missedCulpritShas.map((sha) => (
                <code
                  key={`missed-${sha}`}
                  className="rounded-[4px] border px-2 py-0.5 font-mono text-[12px] font-medium"
                  style={{
                    borderColor: 'var(--paid-border)',
                    backgroundColor: 'var(--paid-wash)',
                    color: 'var(--diff-del-text)',
                  }}
                >
                  {sha}
                </code>
              ))}
            </div>
          )}

          <div className="mt-5 border-t border-[var(--color-rule)] pt-4">
            <div className="mb-2 text-[12px] font-medium text-[var(--color-muted)]">
              Top-{rag.topK} retrieved shards
            </div>
            {rag.matches.length === 0 ? (
              <div className="rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2.5 text-[12px] text-[var(--color-muted)]">
                No matching chunks retrieved by BM25 baseline.
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-rule)] rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]">
                {rag.matches.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="flex min-w-0 items-center justify-between gap-3 px-3 py-2 text-[12px]"
                  >
                    <span className="min-w-0 flex-1 break-words font-mono text-[var(--color-print)]">
                      {m.sourceRef}
                    </span>
                    <span className="fig shrink-0 font-medium text-[var(--color-muted)]">
                      {m.score}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});
