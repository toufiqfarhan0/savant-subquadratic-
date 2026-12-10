'use client';

import { useEffect, useState } from 'react';
import { isTraceRunResult, readJsonResponseSafe } from '@/lib/client-validators';
import { CausalTimelineSvg } from './CausalTimelineSvg';
import { FixAndFollowUpPanel } from './FixAndFollowUpPanel';
import { RagVsSavantPanel } from './RagVsSavantPanel';
import { TargetDeck, type PresetSummary } from './TargetDeck';
import { TelemetryHeader } from './TelemetryHeader';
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

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
      <TelemetryHeader
        subqOnline={subqOnline}
        demoOnly={demoOnly}
        onToggleDemoOnly={setDemoOnly}
        traceResult={traceResult}
      />

      <TargetDeck
        presets={presets}
        sourceMode={sourceMode}
        onChangeSourceMode={setSourceMode}
        selectedPresetId={selectedPresetId}
        onSelectPreset={(id) => {
          setSelectedPresetId(id);
        }}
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
        <div className="rounded-[6px] border border-[#D4A72C]/40 bg-[#D4A72C]/10 px-4 py-2.5 font-mono text-xs text-[#D4A72C]">
          TARGET STAGED: {selectedPresetId} — click TRACE CAUSAL CHAIN above to run live analysis on this repository.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[6px] border border-[#F87171]/50 bg-[#F87171]/15 px-4 py-3 font-mono text-xs text-[#F87171]"
        >
          TRACE ERROR: {errorMsg}
        </div>
      )}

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
    </main>
  );
}
