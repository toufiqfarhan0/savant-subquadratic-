import { ChronoTraceApp } from '@/components/ChronoTraceApp';
import type { PresetSummary } from '@/components/TargetDeck';
import { INCIDENT_PRESETS } from '@/data/presets';
import { PRESET_REPLAYS } from '@/data/presets/replays';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, estimateTokens, packContext } from '@/lib/repo-packer';
import { getSubqConfig } from '@/lib/subq-client';
import type { TraceRunResult } from '@/types/chronotrace';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const presets: PresetSummary[] = INCIDENT_PRESETS.map((preset) => {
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

  const firstPreset = INCIDENT_PRESETS[0]!;
  const packed = packContext(firstPreset, DEFAULT_PACK_BUDGET);
  const ragBaseline = runRagBaseline(firstPreset, 5);
  const replay = PRESET_REPLAYS[firstPreset.id]!;

  const initialResult: TraceRunResult = {
    mode: 'cached-replay',
    presetId: firstPreset.id,
    repoName: firstPreset.repoName,
    responseId: `replay_${firstPreset.id}`,
    conversationId: `replay_conv_${firstPreset.id}`,
    packedStats: {
      estimatedTokens: packed.ok ? packed.data.estimatedTokens : 0,
      maxTokens: DEFAULT_PACK_BUDGET,
      includedFilesCount: packed.ok ? packed.data.includedFilesCount : firstPreset.files.length,
      includedCommitsCount: packed.ok ? packed.data.includedCommitsCount : firstPreset.commits.length,
      totalCommitsCount: firstPreset.commits.length,
    },
    snapScores: replay.snapScores,
    analysis: replay.analysis,
    ragBaseline,
    usage: {
      inputTokens: 0,
      cachedTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      totalTokens: 0,
      latencyMs: 120,
      estimatedCostUsd: 0,
    },
    reasoningSummary: replay.reasoningSummary,
  };

  return (
    <ChronoTraceApp
      presets={presets}
      initialResult={initialResult}
      subqOnline={Boolean(getSubqConfig())}
    />
  );
}
