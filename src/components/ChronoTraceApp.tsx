'use client';

import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { isTraceRunResult, readJsonResponseSafe } from '@/lib/client-validators';
import { ArchitectureProofSection } from './ArchitectureProofSection';
import { CausalTimelineSvg } from './CausalTimelineSvg';
import { FixAndFollowUpPanel } from './FixAndFollowUpPanel';
import { HeroStage } from './HeroStage';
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
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [traceResult, setTraceResult] = useState<TraceRunResult>(initialResult);

  useEffect(() => {
    if (!isRunning) {
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  async function runTrace(overridePresetId?: string) {
    if (isRunning) return;
    setIsRunning(true);
    setErrorMsg(null);
    const activePreset = overridePresetId ?? selectedPresetId;

    try {
      const res = await fetch('/api/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        return;
      }
      if (!isTraceRunResult(parsed.data)) {
        setErrorMsg('Unexpected response structure from /api/trace.');
        return;
      }

      setTraceResult(parsed.data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error running trace.');
    } finally {
      setIsRunning(false);
    }
  }

  function handleHeroQuickLaunch() {
    const el = document.getElementById('workbench');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    void runTrace();
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen">
        <Navbar
          subqOnline={subqOnline}
          demoOnly={demoOnly}
          onToggleDemoOnly={setDemoOnly}
          traceResult={traceResult}
        />

        <main>
          <HeroStage onQuickLaunch={handleHeroQuickLaunch} />

          <ArchitectureProofSection />

          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 pb-12 sm:px-6">
            <TargetDeck
              presets={presets}
              sourceMode={sourceMode}
              onChangeSourceMode={setSourceMode}
              selectedPresetId={selectedPresetId}
              onSelectPreset={setSelectedPresetId}
              githubRepo={githubRepo}
              onChangeGithubRepo={setGithubRepo}
              customStackTrace={customStackTrace}
              onChangeCustomStackTrace={setCustomStackTrace}
              reasoningEffort={reasoningEffort}
              onChangeReasoningEffort={setReasoningEffort}
              isRunning={isRunning}
              elapsedSec={elapsedSec}
              onRunTrace={() => void runTrace()}
            />

            {sourceMode === 'preset' && selectedPresetId !== traceResult.presetId && !isRunning && (
              <div className="alert-amber rounded-[10px] px-4 py-2.5 text-xs">
                Target staged: <code className="font-mono">{selectedPresetId}</code>. Click Trace causal chain above to run analysis on this repository.
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="alert-red rounded-[10px] px-4 py-3 text-xs"
              >
                Trace error: {errorMsg}
              </div>
            )}

            {isRunning ? (
              <div className="space-y-4" aria-busy="true" aria-label="Running causal trace">
                <div className="surface-panel p-5">
                  <div className="mb-3 text-xs font-medium text-[var(--ink-secondary)]">
                    Running SubQ Snap pre-triage and Savant 4M causal synthesis ({elapsedSec}s)...
                  </div>
                  <div className="h-14 rounded-[6px] bg-[var(--bg-inset)]" />
                </div>
                <div className="surface-panel p-6">
                  <div className="mb-4 h-5 w-56 rounded bg-[var(--bg-inset)]" />
                  <div className="h-44 rounded-[6px] bg-[var(--bg-inset)]" />
                </div>
              </div>
            ) : (
              <>
                <TokenGaugeStrip result={traceResult} />

                <CausalTimelineSvg
                  key={traceResult.responseId}
                  chain={traceResult.analysis.causalChain}
                  snapScores={traceResult.snapScores}
                  invariantBroken={traceResult.analysis.invariantBroken}
                  rootCauseSummary={traceResult.analysis.rootCauseSummary}
                />

                <RagVsSavantPanel rag={traceResult.ragBaseline} analysis={traceResult.analysis} />

                <FixAndFollowUpPanel
                  key={`fix-${traceResult.responseId}`}
                  patch={traceResult.analysis.patch}
                  responseId={traceResult.responseId}
                />
              </>
            )}
          </div>
        </main>

        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-inset)]">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>ChronoTrace: Repository-Scale Causal Incident Engine</span>
            <span>Built on SubQ Savant 1.4 (4M context) and SubQ Snap 1.3</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
