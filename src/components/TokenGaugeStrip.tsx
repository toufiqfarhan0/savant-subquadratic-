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
    <section className="bezel-panel p-4 sm:p-5" aria-label="SubQ Savant 4M telemetry">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
        <div className="flex items-center gap-4 md:col-span-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
              <circle
                cx="44"
                cy="44"
                r="36"
                fill="none"
                stroke="#243857"
                strokeWidth="6"
              />
              <circle
                cx="44"
                cy="44"
                r="36"
                fill="none"
                stroke="#D4A72C"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 450ms ease-out' }}
              />
            </svg>
            <div className="absolute text-center">
              <div className="font-mono text-xs font-bold text-[#E8EEF8]">
                {(packedStats.estimatedTokens / 1000).toFixed(1)}K
              </div>
              <div className="mono-label text-xs text-[#8FA3BF]">/ 3.5M</div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center gap-2">
              <span
                className={`mono-label rounded px-2 py-0.5 text-xs font-semibold ${
                  mode === 'live-subq'
                    ? 'border border-[#4ADE80]/40 bg-[#4ADE80]/15 text-[#4ADE80]'
                    : 'border border-[#D4A72C]/40 bg-[#D4A72C]/15 text-[#D4A72C]'
                }`}
              >
                {mode === 'live-subq' ? 'LIVE SUBQ API' : 'CACHED REPLAY'}
              </span>
            </div>
            <div className="text-sm font-semibold text-[#E8EEF8]">{result.repoName}</div>
            <div className="font-mono text-xs text-[#8FA3BF]">
              {packedStats.includedFilesCount} files + {packedStats.includedCommitsCount}/
              {packedStats.totalCommitsCount} commits in 1 shot
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:col-span-8">
          <div className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3">
            <div className="mono-label text-xs text-[#8FA3BF]">Savant Input</div>
            <div className="mt-1 font-mono text-base font-bold text-[#E8EEF8]">
              {usage.inputTokens > 0 ? usage.inputTokens.toLocaleString() : 'Replay'}
            </div>
            <div className="text-xs text-[#8FA3BF]">tokens ingested</div>
          </div>

          <div className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3">
            <div className="mono-label text-xs text-[#8FA3BF]">Cached Hit</div>
            <div className="mt-1 font-mono text-base font-bold text-[#4ADE80]">
              {usage.cachedTokens.toLocaleString()}
            </div>
            <div className="text-xs text-[#8FA3BF]">@ $0.01 / 1M</div>
          </div>

          <div className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3">
            <div className="mono-label text-xs text-[#8FA3BF]">Reasoning</div>
            <div className="mt-1 font-mono text-base font-bold text-[#D4A72C]">
              {usage.reasoningTokens.toLocaleString()}
            </div>
            <div className="text-xs text-[#8FA3BF]">tokens thought</div>
          </div>

          <div className="rounded-[6px] border border-[#243857] bg-[#0B1220] p-3">
            <div className="mono-label text-xs text-[#8FA3BF]">Run Cost / Time</div>
            <div className="mt-1 font-mono text-base font-bold text-[#E8EEF8]">
              ${usage.estimatedCostUsd.toFixed(4)}
            </div>
            <div className="text-xs text-[#8FA3BF]">{(usage.latencyMs / 1000).toFixed(2)}s</div>
          </div>
        </div>
      </div>
    </section>
  );
}
