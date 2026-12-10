'use client';

import { GitBranch, Play, Search, Terminal } from 'lucide-react';

export interface PresetSummary {
  id: string;
  repoName: string;
  branch: string;
  title: string;
  summary: string;
  stackTrace: string;
  filesCount: number;
  commitsCount: number;
  culpritCount: number;
  estimatedTokens: number;
}

interface TargetDeckProps {
  presets: PresetSummary[];
  sourceMode: 'preset' | 'github';
  onChangeSourceMode: (mode: 'preset' | 'github') => void;
  selectedPresetId: string;
  onSelectPreset: (id: string) => void;
  githubRepo: string;
  onChangeGithubRepo: (val: string) => void;
  customStackTrace: string;
  onChangeCustomStackTrace: (val: string) => void;
  reasoningEffort: 'low' | 'high';
  onChangeReasoningEffort: (val: 'low' | 'high') => void;
  isRunning: boolean;
  elapsedSec: number;
  onRunTrace: () => void;
}

export function TargetDeck({
  presets,
  sourceMode,
  onChangeSourceMode,
  selectedPresetId,
  onSelectPreset,
  githubRepo,
  onChangeGithubRepo,
  customStackTrace,
  onChangeCustomStackTrace,
  reasoningEffort,
  onChangeReasoningEffort,
  isRunning,
  elapsedSec,
  onRunTrace,
}: TargetDeckProps) {
  const activePreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];

  return (
    <section className="bezel-panel p-4 sm:p-5" aria-label="Incident target selection">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#D4A72C]" aria-hidden="true" />
          <h2 className="mono-label text-xs font-semibold text-[#E8EEF8]">
            01 // Target Repository & Failure Signal
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[6px] border border-[#243857] bg-[#0B1220] p-1">
            <button
              type="button"
              onClick={() => onChangeSourceMode('preset')}
              className={`mono-label min-h-[44px] rounded px-3 text-xs transition-colors ${
                sourceMode === 'preset'
                  ? 'bg-[#1B2D4A] text-[#E8EEF8]'
                  : 'text-[#8FA3BF] hover:text-[#E8EEF8]'
              }`}
            >
              Curated Incidents ({presets.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeSourceMode('github')}
              className={`mono-label min-h-[44px] rounded px-3 text-xs transition-colors ${
                sourceMode === 'github'
                  ? 'bg-[#1B2D4A] text-[#E8EEF8]'
                  : 'text-[#8FA3BF] hover:text-[#E8EEF8]'
              }`}
            >
              Live GitHub Repo
            </button>
          </div>

          <div className="flex rounded-[6px] border border-[#243857] bg-[#0B1220] p-1">
            <button
              type="button"
              onClick={() => onChangeReasoningEffort('low')}
              className={`mono-label min-h-[44px] rounded px-3 text-xs transition-colors ${
                reasoningEffort === 'low'
                  ? 'bg-[#1B2D4A] text-[#D4A72C]'
                  : 'text-[#8FA3BF] hover:text-[#E8EEF8]'
              }`}
              title="Fast Savant reasoning effort"
            >
              Fast Effort
            </button>
            <button
              type="button"
              onClick={() => onChangeReasoningEffort('high')}
              className={`mono-label min-h-[44px] rounded px-3 text-xs transition-colors ${
                reasoningEffort === 'high'
                  ? 'bg-[#1B2D4A] text-[#D4A72C]'
                  : 'text-[#8FA3BF] hover:text-[#E8EEF8]'
              }`}
              title="Deep Savant reasoning effort"
            >
              Deep Effort
            </button>
          </div>
        </div>
      </div>

      {sourceMode === 'preset' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {presets.map((preset) => {
              const selected = preset.id === selectedPresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`flex min-h-[112px] flex-col justify-between rounded-[6px] border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#D4A72C] bg-[#1B2D4A]'
                      : 'border-[#243857] bg-[#0B1220]/70 hover:border-[#8FA3BF]/60'
                  }`}
                >
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="mono-label inline-flex items-center gap-1 text-xs text-[#D4A72C]">
                        <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {preset.repoName}
                      </span>
                      <span className="mono-label shrink-0 text-xs text-[#8FA3BF]">
                        {preset.commitsCount} commits
                      </span>
                    </div>
                    <p className="text-sm font-semibold leading-snug text-[#E8EEF8]">
                      {preset.title}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[#243857] pt-2 text-xs text-[#8FA3BF]">
                    <span>{preset.filesCount} files</span>
                    <span>{preset.culpritCount} hidden culprits</span>
                  </div>
                </button>
              );
            })}
          </div>

          {activePreset && (
            <div className="flex flex-col gap-3 rounded-[6px] border border-[#243857] bg-[#0B1220] p-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="mono-label mb-1 text-xs text-[#8FA3BF]">
                  Failing Stack Trace Signal
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#F87171]">
                  {activePreset.stackTrace}
                </pre>
              </div>
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTrace}
                className="mono-label inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-[6px] bg-[#D4A72C] px-5 text-xs font-bold text-[#0B1220] transition-transform hover:bg-[#e1b53b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {isRunning ? `Tracing (${elapsedSec}s)...` : 'Trace Causal Chain'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <label className="block">
              <span className="mono-label mb-1.5 block text-xs text-[#8FA3BF]">
                Public GitHub Repository
              </span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#8FA3BF]" />
                <input
                  type="text"
                  value={githubRepo}
                  onChange={(e) => onChangeGithubRepo(e.target.value)}
                  placeholder="vercel/swr or https://github.com/owner/repo"
                  className="min-h-[44px] w-full rounded-[6px] border border-[#243857] bg-[#0B1220] pl-9 pr-3 font-mono text-xs text-[#E8EEF8] placeholder:text-[#8FA3BF] focus:border-[#D4A72C] focus:outline-none"
                />
              </div>
            </label>
            <div className="flex flex-wrap gap-2">
              {['vercel/swr', 'colinhacks/zod'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onChangeGithubRepo(sample)}
                  className="mono-label min-h-[44px] rounded border border-[#243857] bg-[#0B1220] px-3 text-xs text-[#8FA3BF] hover:border-[#D4A72C] hover:text-[#E8EEF8]"
                >
                  Fill: {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 lg:col-span-7">
            <label className="block">
              <span className="mono-label mb-1.5 block text-xs text-[#8FA3BF]">
                Failing Stack Trace or Issue Symptom
              </span>
              <textarea
                rows={3}
                value={customStackTrace}
                onChange={(e) => onChangeCustomStackTrace(e.target.value)}
                placeholder="TypeError: Cannot read properties of undefined... or describe the regression symptom"
                className="w-full rounded-[6px] border border-[#243857] bg-[#0B1220] p-3 font-mono text-xs text-[#E8EEF8] placeholder:text-[#8FA3BF] focus:border-[#D4A72C] focus:outline-none"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTrace}
                className="mono-label inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[6px] bg-[#D4A72C] px-5 text-xs font-bold text-[#0B1220] transition-transform hover:bg-[#e1b53b] active:scale-[0.98] disabled:opacity-60 sm:w-auto"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {isRunning ? `Ingesting & Tracing (${elapsedSec}s)...` : 'Ingest & Trace Repo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
