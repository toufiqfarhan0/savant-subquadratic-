import { ChronoTraceApp } from '@/components/ChronoTraceApp';
import type { PresetSummary } from '@/components/TargetDeck';
import { INCIDENT_PRESETS } from '@/data/presets';
import { PRESET_REPLAYS } from '@/data/presets/replays';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, estimateTokens, packContext } from '@/lib/repo-packer';
import { getSubqConfig } from '@/lib/subq-client';
import type { TraceRunResult } from '@/types/chronotrace';

export const dynamic = 'force-dynamic';

const PRESET_SUMMARIES: PresetSummary[] = INCIDENT_PRESETS.map((preset) => {
  const approxText =
    preset.stackTrace +
    preset.files.map((f) => f.content).join('\n') +
    preset.commits.map((c) => c.diff + c.message).join('\n');
  return {
    id: preset.id,
    repoName: preset.repoName,
    branch: preset.branch,
    title: preset.title,
    summary: preset.summary,
    stackTrace: preset.stackTrace,
    filesCount: preset.files.length,
    commitsCount: preset.commits.length,
    culpritCount: preset.knownCulpritShas?.length ?? 0,
    estimatedTokens: estimateTokens(approxText),
  };
});

const FIRST_PRESET = INCIDENT_PRESETS[0]!;
const DEFAULT_PACKED = packContext(FIRST_PRESET, DEFAULT_PACK_BUDGET);
const DEFAULT_RAG = runRagBaseline(FIRST_PRESET, 5);
const DEFAULT_REPLAY = PRESET_REPLAYS[FIRST_PRESET.id]!;

const INITIAL_RESULT: TraceRunResult = {
  mode: 'cached-replay',
  presetId: FIRST_PRESET.id,
  repoName: FIRST_PRESET.repoName,
  responseId: `replay_${FIRST_PRESET.id}`,
  conversationId: `replay_conv_${FIRST_PRESET.id}`,
  packedStats: {
    estimatedTokens: DEFAULT_PACKED.ok ? DEFAULT_PACKED.data.estimatedTokens : 0,
    maxTokens: DEFAULT_PACK_BUDGET,
    includedFilesCount: DEFAULT_PACKED.ok
      ? DEFAULT_PACKED.data.includedFilesCount
      : FIRST_PRESET.files.length,
    includedCommitsCount: DEFAULT_PACKED.ok
      ? DEFAULT_PACKED.data.includedCommitsCount
      : FIRST_PRESET.commits.length,
    totalCommitsCount: FIRST_PRESET.commits.length,
  },
  snapScores: DEFAULT_REPLAY.snapScores,
  analysis: DEFAULT_REPLAY.analysis,
  ragBaseline: DEFAULT_RAG,
  usage: {
    inputTokens: 0,
    cachedTokens: 0,
    outputTokens: 0,
    reasoningTokens: 0,
    totalTokens: 0,
    latencyMs: 120,
    estimatedCostUsd: 0,
  },
  reasoningSummary: DEFAULT_REPLAY.reasoningSummary,
};

export default function HomePage() {
  const subqOnline = Boolean(getSubqConfig());

  return (
    <ChronoTraceApp
      presets={PRESET_SUMMARIES}
      initialResult={INITIAL_RESULT}
      subqOnline={subqOnline}
    />
  );
}
