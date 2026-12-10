'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Play } from '@phosphor-icons/react';
import { domMax, LazyMotion, MotionConfig } from 'motion/react';
import { isTraceRunResult, readJsonResponseSafe } from '@/lib/client-validators';
import type { LiveBenchmarkSpec } from '@/lib/preset-view-data';
import { CausalTimelineSvg } from './CausalTimelineSvg';
import { FixAndFollowUpPanel } from './FixAndFollowUpPanel';
import { Navbar } from './Navbar';
import { RagVsSavantPanel } from './RagVsSavantPanel';
import { TargetDeck, type PresetSummary } from './TargetDeck';
import { TokenGaugeStrip } from './TokenGaugeStrip';
import type { TraceRunResult } from '@/types/chronotrace';

interface ChronoTraceAppProps {
  presets: PresetSummary[];
  specs: LiveBenchmarkSpec[];
  initialPresetId?: string;
  initialResult: TraceRunResult | null;
  subqOnline: boolean;
}

export function ChronoTraceApp({
  presets,
  specs,
  initialPresetId,
  initialResult,
  subqOnline,
}: ChronoTraceAppProps) {
  const [sourceMode, setSourceMode] = useState<'preset' | 'github'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPresetId ?? presets[0]?.id ?? 'stripe-webhook-pool-deadlock',
  );
  const [githubRepo, setGithubRepo] = useState('');
  const [customStackTrace, setCustomStackTrace] = useState('');
  const [reasoningEffort, setReasoningEffort] = useState<'low' | 'high' | 'max'>('low');
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [traceResult, setTraceResult] = useState<TraceRunResult | null>(initialResult);
  const [runNonce, setRunNonce] = useState(0);
  const [liveStatus, setLiveStatus] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSelectPreset = useCallback((id: string) => {
    setSelectedPresetId(id);
    setErrorMsg(null);
  }, []);

  const handleChangeSourceMode = useCallback((mode: 'preset' | 'github') => {
    setSourceMode(mode);
    setErrorMsg(null);
  }, []);

  const handleCancelTrace = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
    setLiveStatus('Live trace cancelled.');
  }, []);

  const handleExportMarkdown = useCallback(() => {
    if (!traceResult) return;
    const current = traceResult;
    const lines = [
      `# ChronoTrace Postmortem: ${current.analysis.incidentTitle}`,
      `Repository: ${current.repoName}`,
      `Response ID: ${current.responseId}`,
      `Packed Context: ${current.packedStats.estimatedTokens.toLocaleString()} tokens (${current.packedStats.includedCommitsCount} commits)`,
      `Invariant Broken: ${current.analysis.invariantBroken}`,
      '',
      '## Root Cause Summary',
      current.analysis.rootCauseSummary,
      '',
      '## Multi-Commit Causal Chain',
      ...current.analysis.causalChain.map(
        (node) =>
          `${node.step}. [${node.roleInChain}] ${node.sha} (${node.file}) - ${node.title}\n   Mechanism: ${node.mechanism}\n   Why RAG missed: ${node.whyRagMissed}`,
      ),
      '',
      '## RAG Baseline Comparison',
      current.ragBaseline.explanation,
      '',
      '## Fix Patch',
      '```diff',
      current.analysis.patch.unifiedDiff,
      '```',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronotrace-${current.presetId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [traceResult]);

  async function runTrace(overridePresetId?: string) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setErrorMsg(null);
    setLiveStatus('Running live SubQ Snap pre-triage and Savant 4M causal synthesis.');
    const activePreset = overridePresetId ?? selectedPresetId;

    try {
      const res = await fetch('/api/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(
          sourceMode === 'preset'
            ? {
                mode: 'preset',
                presetId: activePreset,
                reasoningEffort,
              }
            : {
                mode: 'github',
                githubRepo,
                stackTrace: customStackTrace,
                reasoningEffort,
              },
        ),
      });

      const parsed = await readJsonResponseSafe(res);
      if (!parsed.ok) {
        setErrorMsg(parsed.error);
        setLiveStatus(`Trace failed: ${parsed.error}`);
        return;
      }
      if (!isTraceRunResult(parsed.data)) {
        setErrorMsg('Unexpected response structure from /api/trace.');
        setLiveStatus('Trace failed due to unexpected response structure.');
        return;
      }

      setTraceResult(parsed.data);
      setRunNonce((n) => n + 1);
      setLiveStatus(`Live causal trace complete for ${parsed.data.repoName}.`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Network error running trace.';
      setErrorMsg(msg);
      setLiveStatus(`Trace failed: ${msg}`);
    } finally {
      if (!controller.signal.aborted) {
        setIsRunning(false);
      }
    }
  }

  const activeSpec = specs.find((s) => s.id === selectedPresetId) ?? specs[0];

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
          <div className="desk border-b border-[var(--color-rule)] pb-6">
            <Navbar
              activeRoute="workbench"
              showWorkbenchControls
              subqOnline={subqOnline}
              hasTraceResult={Boolean(traceResult)}
              onExportMarkdown={handleExportMarkdown}
            />

            <div className="mx-auto max-w-[1440px] px-4 pt-3 md:px-10">
              <h1 className="text-[clamp(1.75rem,3vw,2.4rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--color-ink)]">
                Forensic workbench
              </h1>
              <p className="mt-1.5 max-w-[60ch] text-[15px] text-[var(--color-ink-2)]">
                Run live commit triage with SubQ Snap 1.3 and single-shot 4M causal analysis via SubQ
                Savant 1.4.
              </p>
            </div>
          </div>

          <main id="main-content" tabIndex={-1} className="flex-1 py-8 md:py-10">
            <div className="mx-auto max-w-[1440px] px-4 md:px-10">
              {!subqOnline && (
                <div
                  role="alert"
                  className="mb-6 rounded-[8px] border px-5 py-3.5 text-[14px] font-medium"
                  style={{
                    borderColor: 'var(--paid-border)',
                    backgroundColor: 'var(--paid-wash)',
                    color: 'var(--diff-del-text)',
                  }}
                >
                  SUBQ_API_KEY is not configured on this server. Configure SUBQ_API_KEY in{' '}
                  <code className="font-mono">.env.local</code> to run live causal traces.
                </div>
              )}

              <div className="stock grid grid-cols-1 overflow-hidden lg:grid-cols-[360px_minmax(0,1fr)]">
                <aside className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] lg:border-b-0 lg:border-r">
                  <TargetDeck
                    presets={presets}
                    sourceMode={sourceMode}
                    onChangeSourceMode={handleChangeSourceMode}
                    selectedPresetId={selectedPresetId}
                    onSelectPreset={handleSelectPreset}
                    githubRepo={githubRepo}
                    onChangeGithubRepo={setGithubRepo}
                    customStackTrace={customStackTrace}
                    onChangeCustomStackTrace={setCustomStackTrace}
                    reasoningEffort={reasoningEffort}
                    onChangeReasoningEffort={setReasoningEffort}
                    subqOnline={subqOnline}
                    isRunning={isRunning}
                    onRunTrace={() => void runTrace()}
                    onCancelTrace={handleCancelTrace}
                  />

                  <div className="p-5 text-[13px] leading-relaxed text-[var(--color-muted)]">
                    <div>
                      1. <span className="font-medium text-[var(--color-ink)]">SubQ Snap 1.3</span>{' '}
                      pre-scores commit diffs (<code className="font-mono">/v1/systemone</code>)
                    </div>
                    <div className="mt-1.5">
                      2. <span className="font-medium text-[var(--color-ink)]">SubQ Savant 1.4</span>{' '}
                      solves full context (<code className="font-mono">/v1/responses</code>)
                    </div>
                  </div>
                </aside>

                <div id="workbench-results" className="min-w-0 bg-[var(--color-cotton)]">
                  {errorMsg && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 text-[13px] font-medium"
                      style={{
                        borderColor: 'var(--paid-border)',
                        backgroundColor: 'var(--paid-wash)',
                        color: 'var(--diff-del-text)',
                      }}
                    >
                      <span>Trace failed: {errorMsg}</span>
                      <button
                        type="button"
                        disabled={isRunning || !subqOnline}
                        onClick={() => void runTrace()}
                        className="stock-action stock-action-compact text-[12px]"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {isRunning ? (
                    <div className="p-6 md:p-8" aria-busy="true">
                      <div className="text-[16px] font-semibold text-[var(--color-paid)]">
                        Running live SubQ Snap pre-triage and Savant 4M causal synthesis…
                      </div>
                      <p className="mt-2 max-w-[55ch] text-[14px] text-[var(--color-ink-2)]">
                        Packing source files and git history, pre-scoring commits via SubQ Snap, and
                        synthesizing the multi-commit invariant break in one Savant request.
                      </p>
                      <div className="mt-5 h-44 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]" />
                    </div>
                  ) : traceResult ? (
                    <>
                      {sourceMode === 'preset' && selectedPresetId !== traceResult.presetId && (
                        <div
                          className="border-b px-5 py-3 text-[13px] font-medium"
                          style={{
                            borderColor: 'var(--paid-border)',
                            backgroundColor: 'var(--paid-wash)',
                            color: 'var(--color-paid)',
                          }}
                        >
                          Selected preset: <code className="font-mono">{selectedPresetId}</code>.
                          Press Run causal trace to execute a fresh live run for this repository.
                        </div>
                      )}

                      <TokenGaugeStrip result={traceResult} />

                      <CausalTimelineSvg
                        key={`${traceResult.responseId}-${runNonce}`}
                        chain={traceResult.analysis.causalChain}
                        snapScores={traceResult.snapScores}
                        ragFoundShas={traceResult.ragBaseline.foundCulpritShas}
                        invariantBroken={traceResult.analysis.invariantBroken}
                        rootCauseSummary={traceResult.analysis.rootCauseSummary}
                      />

                      <RagVsSavantPanel
                        rag={traceResult.ragBaseline}
                        analysis={traceResult.analysis}
                      />

                      <FixAndFollowUpPanel
                        key={`fix-${traceResult.responseId}-${runNonce}`}
                        patch={traceResult.analysis.patch}
                        responseId={traceResult.responseId}
                      />
                    </>
                  ) : (
                    <div className="p-6 md:p-8">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-5">
                        <div>
                          <span className="text-[12px] font-medium text-[var(--color-muted)]">
                            Ready for live SubQ Savant run
                          </span>
                          <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
                            {sourceMode === 'preset' && activeSpec
                              ? activeSpec.repoName
                              : 'Public GitHub target'}
                          </h2>
                        </div>
                        <span className="coral-stamp">Unrun</span>
                      </div>

                      {sourceMode === 'preset' && activeSpec ? (
                        <>
                          <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.6] text-[var(--color-ink-2)]">
                            {activeSpec.summary}
                          </p>

                          <div className="mt-6 grid grid-cols-1 gap-4 border-y border-[var(--color-rule)] py-5 sm:grid-cols-3">
                            <div>
                              <div className="text-[12px] font-medium text-[var(--color-muted)]">
                                Context ready
                              </div>
                              <div className="fig mt-1 text-[24px] font-semibold text-[var(--color-print)]">
                                {(activeSpec.estimatedTokens / 1000).toFixed(1)}K
                              </div>
                              <div className="text-[12px] text-[var(--color-muted)]">
                                {activeSpec.filesCount} files and {activeSpec.commitsCount} commits
                              </div>
                            </div>
                            <div>
                              <div className="text-[12px] font-medium text-[var(--color-muted)]">
                                Live Chunked BM25 baseline
                              </div>
                              <div className="fig mt-1 text-[24px] font-semibold text-[var(--color-print)]">
                                {Math.round(activeSpec.ragBaseline.recall * 100)}% recall
                              </div>
                              <div className="text-[12px] text-[var(--color-muted)]">
                                Missed {activeSpec.ragBaseline.missedCulpritShas.length} culprit
                                commits
                              </div>
                            </div>
                            <div>
                              <div className="text-[12px] font-medium text-[var(--color-muted)]">
                                Savant 4M run
                              </div>
                              <div className="mt-1 text-[15px] font-semibold text-[var(--color-paid)]">
                                Not executed yet
                              </div>
                              <div className="text-[12px] text-[var(--color-muted)]">
                                Awaits live API trigger
                              </div>
                            </div>
                          </div>

                          <div className="mt-6 flex flex-wrap items-center gap-4">
                            <button
                              type="button"
                              disabled={!subqOnline}
                              onClick={() => void runTrace()}
                              className="btn btn-ink whitespace-nowrap text-[14px]"
                            >
                              <Play size={15} weight="fill" aria-hidden="true" />
                              <span>Run live causal trace</span>
                            </button>
                            <span className="text-[13px] text-[var(--color-muted)]">
                              Executes live requests to SubQ Snap 1.3 and SubQ Savant 1.4.
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="mt-4 max-w-[58ch] text-[15px] leading-[1.6] text-[var(--color-ink-2)]">
                          Enter a public GitHub repository and failing stack trace on the left, then
                          click Ingest and trace to pack live commits and run SubQ Savant 4M.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>

          <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-8 text-[13px] text-[var(--color-muted)]">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
                ChronoTrace
              </span>
              <div className="flex flex-wrap items-center gap-6">
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                >
                  Overview
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                >
                  How it works
                </Link>
                <Link
                  href="/pipeline"
                  className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                >
                  Pipeline
                </Link>
                <Link
                  href="/pitch"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                >
                  Pitch
                </Link>
                <span>SubQ Savant 1.4 and SubQ Snap 1.3</span>
              </div>
            </div>
          </footer>

          <div className="sr-only" role="status" aria-live="polite">
            {liveStatus}
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
