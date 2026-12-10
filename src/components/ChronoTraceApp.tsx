'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { domMax, LazyMotion, MotionConfig } from 'motion/react';
import { isTraceRunResult, readJsonResponseSafe } from '@/lib/client-validators';
import { ArchitectureBand } from './ArchitectureBand';
import { CausalTimelineSvg } from './CausalTimelineSvg';
import { FixAndFollowUpPanel } from './FixAndFollowUpPanel';
import { HeroDeskShowcase } from './HeroDeskShowcase';
import { Navbar } from './Navbar';
import { RagVsSavantPanel } from './RagVsSavantPanel';
import { TargetDeck, type PresetSummary } from './TargetDeck';
import { TokenGaugeStrip } from './TokenGaugeStrip';
import type { TraceRunResult } from '@/types/chronotrace';

interface ChronoTraceAppProps {
  presets: PresetSummary[];
  initialResult: TraceRunResult;
  subqOnline: boolean;
}

export function ChronoTraceApp({
  presets,
  initialResult,
  subqOnline,
}: ChronoTraceAppProps) {
  const [sourceMode, setSourceMode] = useState<'preset' | 'github'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    presets[0]?.id ?? 'stripe-webhook-pool-deadlock',
  );
  const [githubRepo, setGithubRepo] = useState('vercel/swr');
  const [customStackTrace, setCustomStackTrace] = useState(
    'Error: Stale fallback returned after revalidate race condition across cache and mutate hooks',
  );
  const [demoOnly, setDemoOnly] = useState<boolean>(!subqOnline);
  const [reasoningEffort, setReasoningEffort] = useState<'low' | 'high'>('low');
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [traceResult, setTraceResult] = useState<TraceRunResult>(initialResult);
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

  const scrollToWorkbench = useCallback(() => {
    document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleExportMarkdown = useCallback(() => {
    const current = traceResult;
    const lines = [
      `# ChronoTrace Postmortem: ${current.analysis.incidentTitle}`,
      `Repository: ${current.repoName}`,
      `Execution Mode: ${current.mode}`,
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
    setLiveStatus('Running SubQ Snap pre-triage and Savant 4M causal synthesis.');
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
                demoOnly,
                reasoningEffort,
              }
            : {
                mode: 'github',
                githubRepo,
                stackTrace: customStackTrace,
                demoOnly,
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
      setLiveStatus(`Causal trace complete for ${parsed.data.repoName}.`);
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

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
          <Navbar
            subqOnline={subqOnline}
            demoOnly={demoOnly}
            onToggleDemoOnly={setDemoOnly}
            hasTraceResult={Boolean(traceResult)}
            onExportMarkdown={handleExportMarkdown}
          />

          <main id="main-content" tabIndex={-1} className="flex-1">
            <HeroDeskShowcase
              activeResult={traceResult}
              onJumpToWorkbench={scrollToWorkbench}
              onRunActivePreset={() => {
                scrollToWorkbench();
                void runTrace();
              }}
            />

            {/* Interactive Cotton Stationery Workbench */}
            <section
              id="workbench"
              aria-label="ChronoTrace causal forensic workbench"
              className="bg-[var(--color-paper)] py-12 md:py-16"
            >
              <div className="mx-auto max-w-[1440px] px-4 md:px-10">
                <div className="stock grid grid-cols-1 overflow-hidden lg:grid-cols-[360px_minmax(0,1fr)]">
                  <aside className="border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] lg:border-b-0 lg:border-r">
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
                      isRunning={isRunning}
                      onRunTrace={() => void runTrace()}
                    />

                    <div className="p-5 text-[13px] leading-relaxed text-[var(--color-muted)]">
                      <div>
                        1. <span className="font-medium text-[var(--color-ink)]">SubQ Snap 1.3</span>{' '}
                        scores 35 diffs (<code className="font-mono">/v1/systemone</code>)
                      </div>
                      <div className="mt-1.5">
                        2. <span className="font-medium text-[var(--color-ink)]">SubQ Savant 1.4</span>{' '}
                        traces 4M context (<code className="font-mono">/v1/responses</code>)
                      </div>
                    </div>
                  </aside>

                  <div id="workbench-results" className="min-w-0 bg-[var(--color-cotton)]">
                    {sourceMode === 'preset' &&
                      selectedPresetId !== traceResult.presetId &&
                      !isRunning && (
                        <div
                          className="border-b px-5 py-3 text-[13px] font-medium"
                          style={{
                            borderColor: 'var(--paid-border)',
                            backgroundColor: 'var(--paid-wash)',
                            color: 'var(--color-paid)',
                          }}
                        >
                          Selected preset: <code className="font-mono">{selectedPresetId}</code>.
                          Press Run causal trace to refresh the ledger.
                        </div>
                      )}

                    {errorMsg && (
                      <div
                        role="alert"
                        className="border-b px-5 py-3 text-[13px] font-medium"
                        style={{
                          borderColor: 'var(--paid-border)',
                          backgroundColor: 'var(--paid-wash)',
                          color: 'var(--diff-del-text)',
                        }}
                      >
                        Trace failed: {errorMsg}
                      </div>
                    )}

                    {isRunning ? (
                      <div className="divide-y divide-[var(--color-rule)] p-6" aria-busy="true">
                        <div className="text-[15px] font-medium text-[var(--color-paid)]">
                          Running SubQ Snap pre-triage and Savant 4M causal synthesis…
                        </div>
                        <div className="mt-4 h-48 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)]" />
                      </div>
                    ) : (
                      <>
                        <TokenGaugeStrip result={traceResult} />

                        <CausalTimelineSvg
                          key={`${traceResult.responseId}-${runNonce}`}
                          chain={traceResult.analysis.causalChain}
                          snapScores={traceResult.snapScores}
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
                    )}
                  </div>
                </div>
              </div>
            </section>

            <ArchitectureBand onOpenWorkbench={scrollToWorkbench} />
          </main>

          <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-8 text-[13px] text-[var(--color-muted)]">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
              <span className="font-medium text-[var(--color-ink)]">
                ChronoTrace, Repository Causal Forensics
              </span>
              <div className="flex flex-wrap items-center gap-5">
                <span>Powered by SubQ Savant 1.4 and SubQ Snap 1.3</span>
                <a
                  href="#top"
                  className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                >
                  Back to top
                </a>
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
