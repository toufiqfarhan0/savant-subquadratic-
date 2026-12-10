'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { domMax, LazyMotion, MotionConfig } from 'motion/react';
import { isTraceRunResult, readJsonResponseSafe } from '@/lib/client-validators';
import { CausalTimelineSvg } from './CausalTimelineSvg';
import { FixAndFollowUpPanel } from './FixAndFollowUpPanel';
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

        <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col border-x-2 border-[var(--color-rule)] bg-[var(--color-paper)]">
          <Navbar
            subqOnline={subqOnline}
            demoOnly={demoOnly}
            onToggleDemoOnly={setDemoOnly}
            hasTraceResult={Boolean(traceResult)}
            onExportMarkdown={handleExportMarkdown}
          />

          <div
            id="main-content"
            tabIndex={-1}
            className="grid flex-1 grid-cols-1 lg:grid-cols-[370px_minmax(0,1fr)]"
          >
            {/* Left Coin-Op Intake Rail */}
            <aside className="border-b-2 border-[var(--color-rule)] bg-[var(--color-paper)] lg:sticky lg:top-[60px] lg:max-h-[calc(100dvh-60px)] lg:overflow-y-auto lg:border-b-0 lg:border-r-2">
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

              <div className="p-4 text-xs leading-relaxed text-[var(--color-muted)] md:px-5">
                <div>
                  1. <span className="font-bold text-[var(--color-accent-2)]">SubQ Snap 1.3</span>{' '}
                  pre-scores 35 diffs (<code className="font-mono">/v1/systemone</code>)
                </div>
                <div className="mt-1">
                  2. <span className="font-bold text-[var(--color-accent)]">SubQ Savant 1.4</span>{' '}
                  solves 4M context (<code className="font-mono">/v1/responses</code>)
                </div>
              </div>
            </aside>

            {/* Right Arcade Cabinet Screen */}
            <main className="min-w-0 bg-[var(--color-paper)]">
              {sourceMode === 'preset' && selectedPresetId !== traceResult.presetId && !isRunning && (
                <div className="border-b-2 border-[var(--color-accent)] bg-[var(--color-paper-2)] px-4 py-2.5 text-xs font-bold text-[var(--color-accent)] md:px-6">
                  Selected preset: <code className="font-mono">{selectedPresetId}</code>. Press Run
                  causal trace to update scores.
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="border-b-2 border-[var(--color-crt-r)] bg-[var(--diff-del-bg)] px-4 py-3 text-xs font-bold text-[var(--diff-del-text)] md:px-6"
                >
                  Trace failed: {errorMsg}
                </div>
              )}

              {isRunning ? (
                <div className="divide-y-2 divide-[var(--color-rule)]" aria-busy="true">
                  <div className="px-4 py-6 md:px-6">
                    <div className="text-sm font-bold text-[var(--color-accent-2)]">
                      Running SubQ Snap pre-triage and Savant 4M causal synthesis…
                    </div>
                    <div className="mt-4 h-44 border-2 border-[var(--color-rule)] bg-[var(--color-paper-2)]" />
                  </div>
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

                  <RagVsSavantPanel rag={traceResult.ragBaseline} analysis={traceResult.analysis} />

                  <FixAndFollowUpPanel
                    key={`fix-${traceResult.responseId}-${runNonce}`}
                    patch={traceResult.analysis.patch}
                    responseId={traceResult.responseId}
                  />
                </>
              )}
            </main>
          </div>

          <footer className="border-t-2 border-[var(--color-rule)] bg-[var(--color-shade)] px-4 py-4 text-xs text-[var(--color-muted)] md:px-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-bold text-[var(--color-ink-2)]">
                CHRONOTRACE · After-hours Repository Forensics
              </span>
              <span>SubQ Savant 1.4 (4M context) and SubQ Snap 1.3</span>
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
