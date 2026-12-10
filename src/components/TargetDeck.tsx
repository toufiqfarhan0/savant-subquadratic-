'use client';

import { useEffect, useRef, useState } from 'react';
import { GitBranch, MagnifyingGlass, Play, Stop } from '@phosphor-icons/react';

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
  reasoningEffort: 'low' | 'high' | 'max';
  onChangeReasoningEffort: (val: 'low' | 'high' | 'max') => void;
  subqOnline?: boolean;
  isRunning: boolean;
  onRunTrace: () => void;
  onCancelTrace?: () => void;
}

function ElapsedTimer() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="fig">{sec}s</span>;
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
  subqOnline = true,
  isRunning,
  onRunTrace,
  onCancelTrace,
}: TargetDeckProps) {
  const activePreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
  const sourceRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const effortRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const presetRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const sourceTabs = [
    { key: 'preset' as const, label: `Incident repos (${presets.length})` },
    { key: 'github' as const, label: 'Public GitHub' },
  ];

  const effortOptions = [
    { key: 'low' as const, label: 'Low' },
    { key: 'high' as const, label: 'High' },
    { key: 'max' as const, label: 'Max' },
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
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % effortOptions.length;
      onChangeReasoningEffort(effortOptions[next]!.key);
      effortRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (idx - 1 + effortOptions.length) % effortOptions.length;
      onChangeReasoningEffort(effortOptions[prev]!.key);
      effortRefs.current[prev]?.focus();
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

  function handleGithubSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (githubRepo.trim().length < 3 || !githubRepo.includes('/')) {
      setValidationError('Enter a valid public GitHub repository (e.g. owner/repo).');
      return;
    }
    if (customStackTrace.trim().length < 8) {
      setValidationError('Enter a failing stack trace or symptom (at least 8 characters).');
      return;
    }
    setValidationError(null);
    onRunTrace();
  }

  return (
    <section aria-labelledby="workbench-heading" className="flex flex-col">
      <div className="border-b border-[var(--color-rule)] p-5">
        <h2
          id="workbench-heading"
          className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]"
        >
          Inspect repository
        </h2>
        <p className="mt-1.5 text-[14px] text-[var(--color-muted)]">
          Choose a multi-commit benchmark repository or point ChronoTrace at any public GitHub repo.
        </p>

        <div className="mt-4 flex flex-col gap-2.5">
          <div className="groove flex p-[3px]" role="tablist" aria-label="Target repository source">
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
                  onClick={() => {
                    setValidationError(null);
                    onChangeSourceMode(tab.key);
                  }}
                  onKeyDown={(e) => onSourceKeyDown(idx, e)}
                  className={`min-h-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-[7px] px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed ${
                    active
                      ? 'stock text-[var(--color-ink)]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="groove flex p-[3px]" role="radiogroup" aria-label="Reasoning effort">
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
                  className={`min-h-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-[7px] px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed ${
                    active
                      ? 'stock text-[var(--color-ink)]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {eff.label} effort
                </button>
              );
            })}
          </div>
        </div>
      </div>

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
            className="divide-y divide-[var(--color-rule)] border-b border-[var(--color-rule)]"
          >
            {presets.map((preset, idx) => {
              const selected = preset.id === selectedPresetId;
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
                  className={`relative flex min-h-[56px] w-full cursor-pointer items-start gap-3 px-5 py-4 text-left transition-colors disabled:cursor-not-allowed ${
                    selected
                      ? 'bg-[var(--color-cotton)] text-[var(--color-ink)]'
                      : 'bg-transparent text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-2 left-0 w-[3px] rounded-r transition-opacity ${
                      selected ? 'bg-[var(--color-paid)] opacity-100' : 'opacity-0'
                    }`}
                  />

                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[var(--color-muted)]">
                    <GitBranch size={16} aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[12px] font-medium ${
                          selected ? 'text-[var(--color-paid)]' : 'text-[var(--color-ink-2)]'
                        }`}
                      >
                        {preset.repoName}
                      </span>
                      <span className="fig whitespace-nowrap text-[12px] text-[var(--color-muted)]">
                        {preset.commitsCount} commits
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] font-medium leading-snug text-[var(--color-ink)]">
                      {preset.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activePreset && (
            <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-[var(--color-ink-2)]">
                  Crash signal
                </span>
                <span className="fig text-[12px] text-[var(--color-muted)]">
                  {activePreset.filesCount} files
                </span>
              </div>
              <pre
                tabIndex={0}
                role="region"
                aria-label="Failing stack trace"
                className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-cotton)] p-3 font-mono text-[12px] leading-relaxed text-[var(--diff-del-text)]"
              >
                {activePreset.stackTrace}
              </pre>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  disabled={isRunning || !subqOnline}
                  onClick={onRunTrace}
                  className="btn btn-ink flex-1 whitespace-nowrap text-[15px]"
                >
                  <Play size={15} weight="fill" aria-hidden="true" />
                  {isRunning ? (
                    <span>
                      Tracing (<ElapsedTimer />)…
                    </span>
                  ) : (
                    <span>Run causal trace</span>
                  )}
                </button>
                {isRunning && onCancelTrace && (
                  <button
                    type="button"
                    onClick={onCancelTrace}
                    aria-label="Cancel live trace"
                    className="stock-action stock-action-compact whitespace-nowrap text-[14px]"
                  >
                    <Stop size={15} weight="fill" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <form
          id="panel-github"
          role="tabpanel"
          aria-labelledby="tab-github"
          noValidate
          onSubmit={handleGithubSubmit}
          className="space-y-4 border-b border-[var(--color-rule)] bg-[var(--color-paper)] p-5"
        >
          <div>
            <label
              htmlFor="github-repo-input"
              className="mb-1.5 block text-[13px] font-medium text-[var(--color-ink-2)]"
            >
              Public GitHub repository
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={16}
                weight="regular"
                className="pointer-events-none absolute left-3 top-4 text-[var(--color-muted)]"
                aria-hidden="true"
              />
              <input
                id="github-repo-input"
                name="githubRepo"
                type="text"
                spellCheck={false}
                value={githubRepo}
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'github-validation-error' : undefined}
                onChange={(e) => {
                  setValidationError(null);
                  onChangeGithubRepo(e.target.value);
                }}
                placeholder="owner/repo or https://github.com/owner/repo"
                className="coral-input pl-9 pr-3 font-mono text-[13px]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-stack-trace"
              className="mb-1.5 block text-[13px] font-medium text-[var(--color-ink-2)]"
            >
              Stack trace or regression symptom
            </label>
            <textarea
              id="custom-stack-trace"
              name="stackTrace"
              rows={3}
              spellCheck={false}
              value={customStackTrace}
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? 'github-validation-error' : undefined}
              onChange={(e) => {
                setValidationError(null);
                onChangeCustomStackTrace(e.target.value);
              }}
              placeholder="Paste failing error log, assertion failure, or regression symptom"
              className="coral-input min-h-[92px] py-2.5 font-mono text-[12px] leading-relaxed"
            />
          </div>

          {validationError && (
            <div
              id="github-validation-error"
              role="alert"
              className="rounded-[6px] border p-3 text-[13px] font-medium"
              style={{
                borderColor: 'var(--paid-border)',
                backgroundColor: 'var(--paid-wash)',
                color: 'var(--diff-del-text)',
              }}
            >
              {validationError}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isRunning || !subqOnline}
              className="btn btn-ink flex-1 whitespace-nowrap text-[15px]"
            >
              <Play size={15} weight="fill" aria-hidden="true" />
              {isRunning ? (
                <span>
                  Ingesting (<ElapsedTimer />)…
                </span>
              ) : (
                <span>Ingest and trace</span>
              )}
            </button>
            {isRunning && onCancelTrace && (
              <button
                type="button"
                onClick={onCancelTrace}
                aria-label="Cancel live trace"
                className="stock-action stock-action-compact whitespace-nowrap text-[14px]"
              >
                <Stop size={15} weight="fill" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
