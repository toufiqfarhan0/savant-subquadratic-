import { describe, expect, it } from 'vitest';
import { INCIDENT_PRESETS } from '@/data/presets';
import { parseGitHubRepoSlug } from '@/lib/github-fetcher';
import { getRecordedLiveRun, recordLiveRun } from '@/lib/live-run-store';
import { buildLiveBenchmarkSpecs, buildPresetSummaries } from '@/lib/preset-view-data';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, packContext } from '@/lib/repo-packer';
import type { TraceRunResult } from '@/types/chronotrace';

function makeDummyRun(presetId: string, repoName = 'acme/checkout-relay'): TraceRunResult {
  return {
    mode: 'live-subq',
    presetId,
    repoName,
    responseId: `resp_${presetId}`,
    conversationId: `conv_${presetId}`,
    packedStats: {
      estimatedTokens: 3200,
      maxTokens: DEFAULT_PACK_BUDGET,
      includedFilesCount: 4,
      includedCommitsCount: 10,
      totalCommitsCount: 10,
    },
    snapScores: [],
    analysis: {
      incidentTitle: 'Test incident',
      rootCauseSummary: 'Test root cause.',
      confidence: 0.9,
      invariantBroken: 'Test invariant',
      causalChain: [],
      patch: {
        targetFile: 'src/index.ts',
        unifiedDiff: '--- a/src/index.ts\n+++ b/src/index.ts\n+// fix',
        regressionTest: 'it("works", () => {})',
        explanation: 'Fix',
      },
      ragFailureDiagnosis: 'RAG missed',
    },
    ragBaseline: {
      topK: 5,
      totalChunks: 12,
      matches: [],
      foundCulpritShas: [],
      missedCulpritShas: ['a'],
      recall: 0,
      explanation: 'Missed',
    },
    usage: {
      inputTokens: 3200,
      cachedTokens: 0,
      outputTokens: 300,
      reasoningTokens: 120,
      totalTokens: 3500,
      latencyMs: 1200,
      estimatedCostUsd: 0.001,
    },
    reasoningSummary: 'Test reasoning',
  };
}

describe('curated incident repositories end-to-end invariants', () => {
  it('packs all 3 benchmark repositories inside 3.5M budget and preserves all known culprits', () => {
    expect(INCIDENT_PRESETS).toHaveLength(3);
    for (const preset of INCIDENT_PRESETS) {
      const packed = packContext(preset, DEFAULT_PACK_BUDGET);
      expect(packed.ok).toBe(true);
      if (!packed.ok) continue;

      expect(packed.data.estimatedTokens).toBeLessThanOrEqual(DEFAULT_PACK_BUDGET);
      for (const sha of preset.knownCulpritShas ?? []) {
        expect(packed.data.includedCommitShas).toContain(sha);
      }
    }
  });

  it('proves Top-5 chunked RAG misses >= 1 culprit commit across every preset', () => {
    for (const preset of INCIDENT_PRESETS) {
      const rag = runRagBaseline(preset, 5);
      expect(rag.missedCulpritShas.length).toBeGreaterThanOrEqual(1);
      expect(rag.recall).toBeLessThan(1);
    }
  });

  it('parses valid GitHub slugs safely and rejects traversal or invalid hosts', () => {
    expect(parseGitHubRepoSlug('vercel/swr')).toEqual({ owner: 'vercel', repo: 'swr' });
    expect(parseGitHubRepoSlug('https://github.com/colinhacks/zod.git')).toEqual({
      owner: 'colinhacks',
      repo: 'zod',
    });
    expect(parseGitHubRepoSlug('http://localhost:8080/internal')).toBeNull();
    expect(parseGitHubRepoSlug('not a repo!')).toBeNull();
    expect(parseGitHubRepoSlug('../etc')).toBeNull();
    expect(parseGitHubRepoSlug('owner/..')).toBeNull();
    expect(parseGitHubRepoSlug('owner/.')).toBeNull();
  });

  it('records, retrieves, and LRU-evicts live runs in live-run-store and builds view specs cleanly', () => {
    for (let i = 0; i < 26; i++) {
      recordLiveRun(makeDummyRun(`evict-test-${i}`, `org/repo-${i}`));
    }
    expect(getRecordedLiveRun('evict-test-0')).toBeNull();
    expect(getRecordedLiveRun('evict-test-1')).toBeNull();
    expect(getRecordedLiveRun('evict-test-25')?.responseId).toBe('resp_evict-test-25');

    const summaries = buildPresetSummaries();
    expect(summaries).toHaveLength(3);
    const specs = buildLiveBenchmarkSpecs();
    expect(specs).toHaveLength(3);
    for (const spec of specs) {
      expect(spec.estimatedTokens).toBeGreaterThan(0);
      expect(spec.commitsPreview.length).toBeLessThanOrEqual(3);
    }
  });
});
