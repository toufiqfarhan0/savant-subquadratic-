'use client';

import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { RagBaselineResult, SavantCausalAnalysis } from '@/types/chronotrace';

interface RagVsSavantPanelProps {
  rag: RagBaselineResult;
  analysis: SavantCausalAnalysis;
}

export function RagVsSavantPanel({ rag, analysis }: RagVsSavantPanelProps) {
  const ragPct = Math.round(rag.recall * 100);
  const savantCount = analysis.causalChain.length;

  return (
    <section className="bezel-panel p-4 sm:p-5" aria-label="Savant vs Chunked RAG Comparison">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="mono-label text-xs font-semibold text-[#E8EEF8]">
          03 // Head-to-Head Proof: SubQ Savant 4M vs. Chunked BM25 RAG (Top-{rag.topK})
        </h2>
        <span className="font-mono text-xs text-[#8FA3BF]">
          {rag.totalChunks} chunks scanned (512-token windows)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Savant side */}
        <div className="min-w-0 rounded-[6px] border border-[#4ADE80]/40 bg-[#0B1220] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="mono-label inline-flex items-center gap-1.5 text-xs font-bold text-[#4ADE80]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              SubQ Savant 4M (1 Request)
            </span>
            <span className="mono-label rounded bg-[#4ADE80]/15 px-2 py-0.5 text-xs font-bold text-[#4ADE80]">
              {savantCount}/{savantCount} Chain Linked
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#E8EEF8]">{analysis.ragFailureDiagnosis}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {analysis.causalChain.map((n) => (
              <span
                key={`savant-${n.sha}`}
                className="mono-label rounded border border-[#4ADE80]/40 bg-[#4ADE80]/10 px-2 py-1 text-xs text-[#4ADE80]"
              >
                {n.sha} ({n.roleInChain})
              </span>
            ))}
          </div>
        </div>

        {/* RAG side */}
        <div className="min-w-0 rounded-[6px] border border-[#F87171]/40 bg-[#0B1220] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="mono-label inline-flex items-center gap-1.5 text-xs font-bold text-[#F87171]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Chunked Vector / BM25 RAG
            </span>
            <span className="mono-label rounded bg-[#F87171]/15 px-2 py-0.5 text-xs font-bold text-[#F87171]">
              Recall {ragPct}%
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#E8EEF8]">{rag.explanation}</p>

          {rag.missedCulpritShas.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mono-label text-xs text-[#8FA3BF]">Blind to:</span>
              {rag.missedCulpritShas.map((sha) => (
                <span
                  key={`missed-${sha}`}
                  className="mono-label rounded border border-[#F87171]/40 bg-[#F87171]/10 px-2 py-1 text-xs text-[#F87171]"
                >
                  {sha} MISSED
                </span>
              ))}
            </div>
          )}

          <div className="mt-3 space-y-1.5 border-t border-[#243857] pt-2.5">
            <div className="mono-label text-xs text-[#8FA3BF]">Top-{rag.topK} Chunks Retrieved</div>
            {rag.matches.slice(0, 3).map((m) => (
              <div
                key={m.id}
                className="flex min-w-0 items-center justify-between gap-2 rounded bg-[#142238] px-2.5 py-1.5 font-mono text-xs"
              >
                <span className="min-w-0 flex-1 break-words text-[#E8EEF8]">{m.sourceRef}</span>
                <span className="shrink-0 text-[#8FA3BF]">score {m.score}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
