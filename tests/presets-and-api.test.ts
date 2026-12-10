import { describe, expect, it } from 'vitest';
import { INCIDENT_PRESETS } from '@/data/presets';
import { PRESET_REPLAYS } from '@/data/presets/replays';
import { parseGitHubRepoSlug } from '@/lib/github-fetcher';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, packContext } from '@/lib/repo-packer';

describe('curated presets end-to-end invariants', () => {
  it('packs all 3 presets inside 3.5M budget and preserves all known culprits', () => {
    expect(INCIDENT_PRESETS).toHaveLength(3);
    for (const preset of INCIDENT_PRESETS) {
      const packed = packContext(preset, DEFAULT_PACK_BUDGET);
      expect(packed.ok).toBe(true);
      if (!packed.ok) continue;

      expect(packed.data.estimatedTokens).toBeLessThanOrEqual(DEFAULT_PACK_BUDGET);
      for (const sha of preset.knownCulpritShas ?? []) {
        expect(packed.data.includedCommitShas).toContain(sha);
      }

      const replay = PRESET_REPLAYS[preset.id];
      expect(replay).toBeDefined();
      expect(replay?.analysis.causalChain.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('proves Top-5 chunked RAG misses >= 1 culprit commit across every preset', () => {
    for (const preset of INCIDENT_PRESETS) {
      const rag = runRagBaseline(preset, 5);
      expect(rag.missedCulpritShas.length).toBeGreaterThanOrEqual(1);
      expect(rag.recall).toBeLessThan(1);
    }
  });

  it('parses valid and invalid GitHub repo slugs safely', () => {
    expect(parseGitHubRepoSlug('vercel/swr')).toEqual({ owner: 'vercel', repo: 'swr' });
    expect(parseGitHubRepoSlug('https://github.com/colinhacks/zod.git')).toEqual({
      owner: 'colinhacks',
      repo: 'zod',
    });
    expect(parseGitHubRepoSlug('http://localhost:8080/internal')).toBeNull();
    expect(parseGitHubRepoSlug('not a repo!')).toBeNull();
  });
});
