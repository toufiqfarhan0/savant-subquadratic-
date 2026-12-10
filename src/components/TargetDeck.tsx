'use client';

import Image from 'next/image';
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

const PRESET_ICON_MAP: Record<string, { src: string; alt: string }> = {
  'stripe-webhook-pool-deadlock': { src: '/icons/postgres.svg', alt: 'PostgreSQL pool' },
  'multi-tenant-cache-bleed': { src: '/icons/cloudflare.svg', alt: 'Cloudflare edge cache' },
  'ledger-precision-drift': { src: '/icons/redis.svg', alt: 'Redis ledger' },
};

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
      className="surface-panel scroll-mt-20 p-5 sm:p-6"
      aria-label="Incident target workbench"
    >
      <div className="mb-5 flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <TerminalWindow
            size={18}
            weight="regular"
            className="text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Interactive Causal Workbench
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="relative flex rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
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
                  className={`btn-tactile relative z-10 min-h-[44px] whitespace-nowrap rounded-[6px] px-3 text-xs font-medium lg:min-h-[36px] ${
                    active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="deck-source-pill"
                      transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                      className="absolute inset-0 -z-10 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-panel)]"
                    />
                  )}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            className="relative flex rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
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
                  className={`btn-tactile relative z-10 min-h-[44px] whitespace-nowrap rounded-[6px] px-3 text-xs font-medium lg:min-h-[36px] ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="deck-effort-pill"
                      transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                      className="absolute inset-0 -z-10 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-panel)]"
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
          <div className="overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-panel)]">
            {presets.map((preset, idx) => {
              const selected = preset.id === selectedPresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onSelectPreset(preset.id)}
                  className={`btn-tactile flex w-full flex-col gap-2 px-4 py-3.5 text-left sm:flex-row sm:items-center sm:justify-between ${
                    idx > 0 ? 'border-t border-[var(--border-subtle)]' : ''
                  } ${
                    selected
                      ? 'border-l-2 border-l-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-xs font-medium ${
                          selected ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {PRESET_ICON_MAP[preset.id] ? (
                          <Image
                            src={PRESET_ICON_MAP[preset.id]!.src}
                            alt={PRESET_ICON_MAP[preset.id]!.alt}
                            width={18}
                            height={16}
                            unoptimized
                            className="h-4 w-auto shrink-0"
                          />
                        ) : (
                          <GitBranch size={13} weight="regular" aria-hidden="true" />
                        )}
                        {preset.repoName}
                      </span>
                      <span className="text-sm font-medium text-[var(--ink-primary)]">
                        {preset.title}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-4 whitespace-nowrap text-xs tabular-nums text-[var(--ink-muted)]">
                    <span>{preset.filesCount} files</span>
                    <span>{preset.commitsCount} commits</span>
                    <span
                      className={`rounded-[5px] px-2 py-0.5 font-medium ${
                        selected ? 'badge-accent' : 'bg-[var(--bg-inset)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {preset.culpritCount} culprits
                    </span>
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
                className="btn-tactile btn-primary inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] px-5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play size={15} weight="fill" aria-hidden="true" />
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
                  size={15}
                  weight="regular"
                  className="pointer-events-none absolute left-3 top-3 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="github-repo-input"
                  name="githubRepo"
                  type="text"
                  value={githubRepo}
                  onChange={(e) => onChangeGithubRepo(e.target.value)}
                  placeholder="vercel/swr or https://github.com/owner/repo"
                  className="min-h-[44px] w-full rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] pl-9 pr-3 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </label>
            <div className="flex flex-wrap gap-2">
              {['vercel/swr', 'colinhacks/zod'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onChangeGithubRepo(sample)}
                  className="btn-tactile hover-accent min-h-[44px] rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--ink-secondary)]"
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
                id="custom-stack-trace"
                name="stackTrace"
                rows={3}
                value={customStackTrace}
                onChange={(e) => onChangeCustomStackTrace(e.target.value)}
                placeholder="TypeError: Cannot read properties of undefined... or describe the regression symptom"
                className="w-full rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTrace}
                className="btn-tactile btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[8px] px-5 text-sm font-medium disabled:opacity-60 sm:w-auto"
              >
                <Play size={15} weight="fill" aria-hidden="true" />
                {isRunning ? `Ingesting (${elapsedSec}s)...` : 'Ingest and trace'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
