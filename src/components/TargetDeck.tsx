'use client';

import { GitBranch, MagnifyingGlass, Play, TerminalWindow } from '@phosphor-icons/react';
import { motion } from 'motion/react';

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
    <section
      id="workbench"
      className="surface-panel p-5 sm:p-6"
      aria-label="Incident target workbench"
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <TerminalWindow size={20} weight="regular" className="text-[var(--accent-amber)]" aria-hidden="true" />
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Interactive Causal Workbench
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="relative flex rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1"
            role="group"
            aria-label="Repository source mode"
          >
            {[
              { key: 'preset' as const, label: `Incident presets (${presets.length})` },
              { key: 'github' as const, label: 'Public GitHub repo' },
            ].map((tab) => {
              const active = sourceMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onChangeSourceMode(tab.key)}
                  className={`btn-tactile relative z-10 min-h-[40px] whitespace-nowrap rounded-[8px] px-3 text-xs font-medium ${
                    active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="deck-source-pill"
                      transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                      className="absolute inset-0 -z-10 rounded-[8px] bg-[var(--bg-elevated)]"
                    />
                  )}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            className="relative flex rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1"
            role="group"
            aria-label="Reasoning effort"
          >
            {[
              { key: 'low' as const, label: 'Fast reasoning' },
              { key: 'high' as const, label: 'Deep reasoning' },
            ].map((eff) => {
              const active = reasoningEffort === eff.key;
              return (
                <button
                  key={eff.key}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onChangeReasoningEffort(eff.key)}
                  className={`btn-tactile relative z-10 min-h-[40px] whitespace-nowrap rounded-[8px] px-3 text-xs font-medium ${
                    active ? 'text-[var(--accent-amber)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="deck-effort-pill"
                      transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                      className="absolute inset-0 -z-10 rounded-[8px] bg-[var(--bg-elevated)]"
                    />
                  )}
                  {eff.label}
                </button>
              );
            })}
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
                  disabled={isRunning}
                  onClick={() => onSelectPreset(preset.id)}
                  className={`btn-tactile flex min-h-[120px] flex-col justify-between rounded-[12px] border p-4 text-left ${
                    selected
                      ? 'border-[var(--accent-amber)] bg-[var(--bg-elevated)]'
                      : 'hover-border border-[var(--border-subtle)] bg-[var(--bg-inset)]'
                  }`}
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent-amber)]">
                        <GitBranch size={14} weight="regular" aria-hidden="true" />
                        {preset.repoName}
                      </span>
                      <span className="whitespace-nowrap text-xs tabular-nums text-[var(--ink-muted)]">
                        {preset.commitsCount} commits
                      </span>
                    </div>
                    <p className="text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                      {preset.title}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between whitespace-nowrap border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--ink-muted)]">
                    <span className="tabular-nums">{preset.filesCount} files</span>
                    <span className="tabular-nums">{preset.culpritCount} planted culprits</span>
                  </div>
                </button>
              );
            })}
          </div>

          {activePreset && (
            <div className="surface-inset flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="mb-1 text-xs font-medium text-[var(--ink-muted)]">
                  Failing stack trace signal
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-[var(--signal-red)]">
                  {activePreset.stackTrace}
                </pre>
              </div>
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTrace}
                className="btn-tactile btn-primary inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play size={16} weight="fill" aria-hidden="true" />
                {isRunning ? `Tracing (${elapsedSec}s)...` : 'Trace causal chain'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Public GitHub repository
              </span>
              <div className="relative">
                <MagnifyingGlass
                  size={16}
                  weight="regular"
                  className="pointer-events-none absolute left-3 top-3.5 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={githubRepo}
                  onChange={(e) => onChangeGithubRepo(e.target.value)}
                  placeholder="vercel/swr or https://github.com/owner/repo"
                  className="min-h-[44px] w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] pl-9 pr-3 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-amber)] focus:outline-none"
                />
              </div>
            </label>
            <div className="flex flex-wrap gap-2">
              {['vercel/swr', 'colinhacks/zod'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onChangeGithubRepo(sample)}
                  className="btn-tactile hover-amber min-h-[44px] rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--ink-secondary)]"
                >
                  Use <span className="font-mono">{sample}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 lg:col-span-7">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                Failing stack trace or issue symptom
              </span>
              <textarea
                rows={3}
                value={customStackTrace}
                onChange={(e) => onChangeCustomStackTrace(e.target.value)}
                placeholder="TypeError: Cannot read properties of undefined... or describe the regression symptom"
                className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-amber)] focus:outline-none"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTrace}
                className="btn-tactile btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-5 text-sm font-semibold disabled:opacity-60 sm:w-auto"
              >
                <Play size={16} weight="fill" aria-hidden="true" />
                {isRunning ? `Ingesting (${elapsedSec}s)...` : 'Ingest and trace'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
