'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { GitBranch, MagnifyingGlass, Play } from '@phosphor-icons/react';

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
  onRunTrace: () => void;
}

const PRESET_ICON_MAP: Record<string, { src: string; alt: string }> = {
  'stripe-webhook-pool-deadlock': { src: '/icons/postgres.svg', alt: 'PostgreSQL pool' },
  'multi-tenant-cache-bleed': { src: '/icons/cloudflare.svg', alt: 'Edge gateway' },
  'double-credit-refund-race': { src: '/icons/redis.svg', alt: 'Ledger store' },
};

function ElapsedTimer() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{sec}s</span>;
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
  onRunTrace,
}: TargetDeckProps) {
  const activePreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
  const sourceRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const effortRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const presetRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const sourceTabs = [
    { key: 'preset' as const, label: `Presets (${presets.length})` },
    { key: 'github' as const, label: 'Public GitHub' },
  ];

  const effortOptions = [
    { key: 'low' as const, label: 'Low effort' },
    { key: 'high' as const, label: 'High effort' },
  ];

  function onSourceKeyDown(idx: number, e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = (idx + 1) % sourceTabs.length;
      onChangeSourceMode(sourceTabs[next]!.key);
      sourceRefs.current[next]?.focus();
    }
  }

  function onEffortKeyDown(idx: number, e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = (idx + 1) % effortOptions.length;
      onChangeReasoningEffort(effortOptions[next]!.key);
      effortRefs.current[next]?.focus();
    }
  }

  function onPresetKeyDown(idx: number, e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % presets.length;
      onSelectPreset(presets[next]!.id);
      presetRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + presets.length) % presets.length;
      onSelectPreset(presets[prev]!.id);
      presetRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelectPreset(presets[0]!.id);
      presetRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = presets.length - 1;
      onSelectPreset(presets[last]!.id);
      presetRefs.current[last]?.focus();
    }
  }

  return (
    <section aria-labelledby="workbench-heading" className="flex flex-col">
      {/* Cabinet Marquee Title Block */}
      <div className="crt border-b-2 border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-5 md:px-5">
        <h1
          id="workbench-heading"
          className="arcade-display text-2xl tracking-normal text-[var(--color-ink)]"
        >
          TRACE THE CHAIN
        </h1>
        <p className="mt-2 text-sm text-[var(--color-ink-2)]">
          Load a full repository, commit diffs, and crash trace into SubQ Savant 4M.
        </p>

        {/* Source & Effort Switches */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div
            className="flex flex-1 border-2 border-[var(--color-rule)] bg-[var(--color-paper)] p-[2px]"
            role="tablist"
            aria-label="Target repository source"
          >
            {sourceTabs.map((tab, idx) => {
              const active = sourceMode === tab.key;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    sourceRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${tab.key}`}
                  aria-selected={active}
                  aria-controls={`panel-${tab.key}`}
                  tabIndex={active ? 0 : -1}
                  aria-disabled={isRunning}
                  disabled={isRunning}
                  onClick={() => onChangeSourceMode(tab.key)}
                  onKeyDown={(e) => onSourceKeyDown(idx, e)}
                  className="min-h-[44px] flex-1 whitespace-nowrap px-2.5 text-xs font-bold disabled:cursor-not-allowed md:min-h-[34px]"
                  style={{
                    backgroundColor: active ? 'var(--color-accent-2)' : 'transparent',
                    color: active ? 'var(--color-accent-ink)' : 'var(--color-ink-2)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            className="flex border-2 border-[var(--color-rule)] bg-[var(--color-paper)] p-[2px]"
            role="radiogroup"
            aria-label="Reasoning effort"
          >
            {effortOptions.map((eff, idx) => {
              const active = reasoningEffort === eff.key;
              return (
                <button
                  key={eff.key}
                  ref={(el) => {
                    effortRefs.current[idx] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  aria-disabled={isRunning}
                  disabled={isRunning}
                  onClick={() => onChangeReasoningEffort(eff.key)}
                  onKeyDown={(e) => onEffortKeyDown(idx, e)}
                  className="min-h-[44px] whitespace-nowrap px-2.5 text-xs font-bold disabled:cursor-not-allowed md:min-h-[34px]"
                  style={{
                    backgroundColor: active ? 'var(--color-accent)' : 'transparent',
                    color: active ? 'var(--color-accent-ink)' : 'var(--color-ink-2)',
                  }}
                >
                  {eff.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabpanel: Coin-Op Cursor Row Selector */}
      {sourceMode === 'preset' ? (
        <div
          id="panel-preset"
          role="tabpanel"
          aria-labelledby="tab-preset"
          className="flex flex-col"
        >
          <div
            role="listbox"
            aria-label="Incident presets"
            className="divide-y divide-[var(--color-rule)] border-b-2 border-[var(--color-rule)]"
          >
            {presets.map((preset, idx) => {
              const selected = preset.id === selectedPresetId;
              const icon = PRESET_ICON_MAP[preset.id];
              return (
                <button
                  key={preset.id}
                  ref={(el) => {
                    presetRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-active={selected ? 'true' : 'false'}
                  tabIndex={selected ? 0 : -1}
                  disabled={isRunning}
                  onClick={() => onSelectPreset(preset.id)}
                  onKeyDown={(e) => onPresetKeyDown(idx, e)}
                  className="arcade-cursor-row flex min-h-[48px] w-full items-start gap-2.5 px-4 py-3 text-left disabled:cursor-not-allowed md:px-5"
                >
                  <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center font-mono text-xs font-bold">
                    {selected ? (
                      <span aria-hidden="true">&gt;</span>
                    ) : icon ? (
                      <Image
                        src={icon.src}
                        alt=""
                        width={16}
                        height={16}
                        unoptimized
                        className="h-3.5 w-auto"
                      />
                    ) : (
                      <GitBranch size={14} aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{
                          color: selected ? 'var(--color-accent-ink)' : 'var(--color-accent-2)',
                        }}
                      >
                        {preset.repoName}
                      </span>
                      <span
                        className="whitespace-nowrap text-xs font-bold tabular-nums"
                        style={{
                          color: selected ? 'var(--color-accent-ink)' : 'var(--color-muted)',
                        }}
                      >
                        {preset.commitsCount} commits
                      </span>
                    </div>
                    <p
                      className="mt-0.5 text-sm font-bold leading-snug"
                      style={{
                        color: selected ? 'var(--color-accent-ink)' : 'var(--color-ink)',
                      }}
                    >
                      {preset.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activePreset && (
            <div className="border-b-2 border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 md:px-5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--color-accent)]">
                  Crash signal
                </span>
                <span className="text-xs font-bold tabular-nums text-[var(--color-muted)]">
                  {activePreset.filesCount} files
                </span>
              </div>
              <pre
                tabIndex={0}
                role="region"
                aria-label="Failing stack trace"
                className="max-h-28 overflow-auto whitespace-pre-wrap break-words border-2 border-[var(--color-rule)] bg-[var(--color-paper)] p-2.5 font-mono text-xs leading-relaxed text-[var(--diff-del-text)]"
              >
                {activePreset.stackTrace}
              </pre>
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunTrace}
                className="arcade-btn mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap px-5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play size={15} weight="fill" className="translate-x-[1px]" aria-hidden="true" />
                {isRunning ? (
                  <span>
                    TRACING (<ElapsedTimer />)…
                  </span>
                ) : (
                  'Run causal trace'
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <form
          id="panel-github"
          role="tabpanel"
          aria-labelledby="tab-github"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onRunTrace();
          }}
          className="space-y-3 border-b-2 border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 md:px-5"
        >
          <div>
            <label
              htmlFor="github-repo-input"
              className="mb-1.5 block text-xs font-bold text-[var(--color-ink-2)]"
            >
              Public GitHub repository
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                weight="bold"
                className="pointer-events-none absolute left-3 top-4 text-[var(--color-accent-2)]"
                aria-hidden="true"
              />
              <input
                id="github-repo-input"
                name="githubRepo"
                type="text"
                spellCheck={false}
                value={githubRepo}
                onChange={(e) => onChangeGithubRepo(e.target.value)}
                placeholder="owner/repo or GitHub URL"
                className="min-h-[48px] w-full border-2 border-[var(--color-muted)] bg-[var(--color-paper)] pl-9 pr-3 font-mono text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] sm:text-xs"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {['vercel/swr', 'colinhacks/zod'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onChangeGithubRepo(sample)}
                  className="arcade-btn-secondary min-h-[44px] px-3 text-xs md:min-h-[34px]"
                >
                  Use <span className="font-mono">{sample}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-stack-trace"
              className="mb-1.5 block text-xs font-bold text-[var(--color-ink-2)]"
            >
              Stack trace or regression symptom
            </label>
            <textarea
              id="custom-stack-trace"
              name="stackTrace"
              rows={3}
              spellCheck={false}
              value={customStackTrace}
              onChange={(e) => onChangeCustomStackTrace(e.target.value)}
              placeholder="TypeError: Cannot read properties of undefined"
              className="w-full border-2 border-[var(--color-muted)] bg-[var(--color-paper)] p-3 font-mono text-base text-[var(--color-ink)] placeholder:text-[var(--color-muted)] sm:text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={isRunning}
            className="arcade-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap px-5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play size={15} weight="fill" className="translate-x-[1px]" aria-hidden="true" />
            {isRunning ? (
              <span>
                INGESTING (<ElapsedTimer />)…
              </span>
            ) : (
              'Ingest and trace'
            )}
          </button>
        </form>
      )}
    </section>
  );
}
