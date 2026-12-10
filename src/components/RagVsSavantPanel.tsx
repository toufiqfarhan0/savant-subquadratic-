'use client';

import { CheckCircle, Warning } from '@phosphor-icons/react';
import type { RagBaselineResult, SavantCausalAnalysis } from '@/types/chronotrace';

interface RagVsSavantPanelProps {
  rag: RagBaselineResult;
  analysis: SavantCausalAnalysis;
}

export function RagVsSavantPanel({ rag, analysis }: RagVsSavantPanelProps) {
  const ragPct = Math.round(rag.recall * 100);
  const savantCount = analysis.causalChain.length;

  return (
    <section className="surface-panel p-5 sm:p-6" aria-label="Savant vs Chunked RAG Comparison">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
          Head-to-head recall: SubQ Savant 4M vs. Chunked BM25 RAG (Top-{rag.topK})
        </h2>
        <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {rag.totalChunks} chunks scanned (512-token windows)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Savant side */}
        <div className="surface-inset-green min-w-0 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--signal-green)]">
              <CheckCircle size={18} weight="regular" className="shrink-0" aria-hidden="true" />
              SubQ Savant 4M (1 request)
            </span>
            <span className="badge-green rounded-[6px] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
              {savantCount}/{savantCount} chain linked
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {analysis.ragFailureDiagnosis}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {analysis.causalChain.map((n) => (
              <span
                key={`savant-${n.sha}`}
                className="badge-green-outline rounded-[6px] px-2.5 py-1 text-xs"
              >
                <span className="font-mono">{n.sha}</span> ({n.roleInChain})
              </span>
            ))}
          </div>
        </div>

        {/* RAG side */}
        <div className="surface-inset-red min-w-0 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--signal-red)]">
              <Warning size={18} weight="regular" className="shrink-0" aria-hidden="true" />
              Chunked Vector / BM25 RAG
            </span>
            <span className="badge-red rounded-[6px] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
              Recall {ragPct}%
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">{rag.explanation}</p>

          {rag.missedCulpritShas.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--ink-muted)]">Blind to:</span>
              {rag.missedCulpritShas.map((sha) => (
                <span
                  key={`missed-${sha}`}
                  className="badge-red-outline rounded-[6px] px-2.5 py-1 text-xs"
                >
                  <span className="font-mono">{sha}</span> missed
                </span>
              ))}
            </div>
          )}

          <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
            <div className="text-xs font-medium text-[var(--ink-muted)]">
              Top-{rag.topK} chunks retrieved
            </div>
            {rag.matches.slice(0, 3).map((m) => (
              <div
                key={m.id}
                className="flex min-w-0 items-center justify-between gap-2 rounded-[6px] bg-[var(--bg-panel)] px-2.5 py-1.5 text-xs"
              >
                <span className="min-w-0 flex-1 break-words font-mono text-[var(--ink-primary)]">
                  {m.sourceRef}
                </span>
                <span className="shrink-0 tabular-nums text-[var(--ink-muted)]">
                  score {m.score}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
