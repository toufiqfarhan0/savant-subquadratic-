import type { PresetSummary } from '@/components/TargetDeck';
import { INCIDENT_PRESETS } from '@/data/presets';
import { PRESET_REPLAYS } from '@/data/presets/replays';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, estimateTokens, packContext } from '@/lib/repo-packer';
import type { TraceRunResult } from '@/types/chronotrace';

export interface LandingPresetItem {
  result: TraceRunResult;
  stackTrace: string;
}

export function buildPresetSummaries(): PresetSummary[] {
  return INCIDENT_PRESETS.map((preset) => {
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
}

export function buildReplayResult(presetId?: string): TraceRunResult {
  const preset = INCIDENT_PRESETS.find((p) => p.id === presetId) ?? INCIDENT_PRESETS[0]!;
  const packed = packContext(preset, DEFAULT_PACK_BUDGET);
  const rag = runRagBaseline(preset, 5);
  const replay = PRESET_REPLAYS[preset.id]!;

  return {
    mode: 'cached-replay',
    presetId: preset.id,
    repoName: preset.repoName,
    responseId: `replay_${preset.id}`,
    conversationId: `replay_conv_${preset.id}`,
    packedStats: {
      estimatedTokens: packed.ok ? packed.data.estimatedTokens : 0,
      maxTokens: DEFAULT_PACK_BUDGET,
      includedFilesCount: packed.ok ? packed.data.includedFilesCount : preset.files.length,
      includedCommitsCount: packed.ok ? packed.data.includedCommitsCount : preset.commits.length,
      totalCommitsCount: preset.commits.length,
    },
    snapScores: replay.snapScores,
    reasoningSummary: replay.reasoningSummary,
    analysis: replay.analysis,
    ragBaseline: rag,
    usage: {
      inputTokens: 0,
      cachedTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      totalTokens: 0,
      latencyMs: 120,
      estimatedCostUsd: 0,
    },
  };
}

export function buildLandingPresetItems(): LandingPresetItem[] {
  return INCIDENT_PRESETS.map((p) => ({
    result: buildReplayResult(p.id),
    stackTrace: p.stackTrace,
  }));
}
