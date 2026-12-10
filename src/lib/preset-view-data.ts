import type { PresetSummary } from '@/components/TargetDeck';
import { INCIDENT_PRESETS } from '@/data/presets';
import { getRecordedLiveRun } from '@/lib/live-run-store';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, estimateTokens, packContext } from '@/lib/repo-packer';
import type { RagBaselineResult, TraceRunResult } from '@/types/chronotrace';

export interface LiveBenchmarkSpec {
  id: string;
  repoName: string;
  branch: string;
  title: string;
  summary: string;
  stackTrace: string;
  filesCount: number;
  commitsCount: number;
  estimatedTokens: number;
  maxTokens: number;
  commitsPreview: Array<{
    sha: string;
    title: string;
    dateIso: string;
    author: string;
  }>;
  ragBaseline: RagBaselineResult;
  liveResult: TraceRunResult | null;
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

export function buildLiveBenchmarkSpecs(): LiveBenchmarkSpec[] {
  return INCIDENT_PRESETS.map((preset) => {
    const packed = packContext(preset, DEFAULT_PACK_BUDGET);
    const rag = runRagBaseline(preset, 5);
    const sortedNewest = [...preset.commits].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
    const liveResult = getRecordedLiveRun(preset.id);

    return {
      id: preset.id,
      repoName: preset.repoName,
      branch: preset.branch,
      title: preset.title,
      summary: preset.summary,
      stackTrace: preset.stackTrace,
      filesCount: packed.ok ? packed.data.includedFilesCount : preset.files.length,
      commitsCount: packed.ok ? packed.data.includedCommitsCount : preset.commits.length,
      estimatedTokens: packed.ok ? packed.data.estimatedTokens : 0,
      maxTokens: DEFAULT_PACK_BUDGET,
      commitsPreview: sortedNewest.slice(0, 3).map((c) => ({
        sha: c.sha,
        title: c.message,
        dateIso: c.dateIso,
        author: c.author,
      })),
      ragBaseline: rag,
      liveResult,
    };
  });
}
