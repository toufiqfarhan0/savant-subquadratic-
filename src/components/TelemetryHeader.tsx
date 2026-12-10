'use client';

import { Download, Radio } from 'lucide-react';
import type { TraceRunResult } from '@/types/chronotrace';

interface TelemetryHeaderProps {
  subqOnline: boolean;
  demoOnly: boolean;
  onToggleDemoOnly: (next: boolean) => void;
  traceResult: TraceRunResult | null;
}

export function TelemetryHeader({
  subqOnline,
  demoOnly,
  onToggleDemoOnly,
  traceResult,
}: TelemetryHeaderProps) {
  function handleExportMarkdown() {
    if (!traceResult) return;
    const lines = [
      `# ChronoTrace Postmortem — ${traceResult.analysis.incidentTitle}`,
      `Repository: ${traceResult.repoName}`,
      `Execution Mode: ${traceResult.mode}`,
      `Packed Context: ${traceResult.packedStats.estimatedTokens.toLocaleString()} tokens (${traceResult.packedStats.includedCommitsCount} commits)`,
      `Invariant Broken: ${traceResult.analysis.invariantBroken}`,
      '',
      '## Root Cause Summary',
      traceResult.analysis.rootCauseSummary,
      '',
      '## Multi-Commit Causal Chain',
      ...traceResult.analysis.causalChain.map(
        (node) =>
          `${node.step}. [${node.roleInChain.toUpperCase()}] ${node.sha} (${node.file}) — ${node.title}\n   Mechanism: ${node.mechanism}\n   Why RAG missed: ${node.whyRagMissed}`,
      ),
      '',
      '## RAG Baseline Comparison',
      traceResult.ragBaseline.explanation,
      '',
      '## Fix Patch',
      '```diff',
      traceResult.analysis.patch.unifiedDiff,
      '```',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronotrace-${traceResult.presetId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <header className="bezel-panel px-4 py-3 sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#243857] bg-[#0B1220]">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="11" stroke="#243857" strokeWidth="1.5" strokeDasharray="2 2" />
              <path d="M6 20 C11 9, 18 23, 26 11" stroke="#D4A72C" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="8" cy="18" r="2.4" fill="#8FA3BF" />
              <circle cx="16" cy="16" r="2.4" fill="#D4A72C" />
              <circle cx="25" cy="11" r="2.6" fill="#4ADE80" />
            </svg>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="mono-label text-base font-bold text-[#E8EEF8] sm:text-lg">
                ChronoTrace
              </h1>
              <span className="mono-label rounded border border-[#D4A72C]/50 bg-[#D4A72C]/15 px-2 py-0.5 text-xs text-[#D4A72C]">
                SubQ Savant 4M + Snap
              </span>
            </div>
            <p className="text-xs text-[#8FA3BF]">
              Full-repo + git-history causal incident engine in one request — zero chunking, zero RAG blindness
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[#243857] bg-[#0B1220] px-3 py-1.5 text-xs">
            <Radio
              className={`h-3.5 w-3.5 ${subqOnline ? 'text-[#4ADE80]' : 'text-[#D4A72C]'}`}
              aria-hidden="true"
            />
            <span className="mono-label text-xs text-[#E8EEF8]">
              {subqOnline ? 'API: Ready' : 'API: Replay'}
            </span>
          </div>

          <div
            className="flex min-h-[44px] items-center rounded-[6px] border border-[#243857] bg-[#0B1220] p-1"
            role="group"
            aria-label="Execution mode toggle"
          >
            <button
              type="button"
              onClick={() => onToggleDemoOnly(false)}
              className={`mono-label min-h-[44px] rounded px-3 text-xs transition-colors ${
                !demoOnly
                  ? 'bg-[#D4A72C] font-semibold text-[#0B1220]'
                  : 'text-[#8FA3BF] hover:text-[#E8EEF8]'
              }`}
            >
              Live SubQ
            </button>
            <button
              type="button"
              onClick={() => onToggleDemoOnly(true)}
              className={`mono-label min-h-[44px] rounded px-3 text-xs transition-colors ${
                demoOnly
                  ? 'bg-[#D4A72C] font-semibold text-[#0B1220]'
                  : 'text-[#8FA3BF] hover:text-[#E8EEF8]'
              }`}
            >
              Instant Replay
            </button>
          </div>

          {traceResult && (
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="mono-label inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-[#243857] bg-[#0B1220] px-3 text-xs text-[#E8EEF8] transition-colors hover:border-[#D4A72C] hover:text-[#D4A72C]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export .MD
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
