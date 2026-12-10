import { describe, expect, it } from 'vitest';
import { estimateTokens, packContext } from '@/lib/repo-packer';
import { runRagBaseline } from '@/lib/rag-baseline';
import {
  extractSnapProbability,
  extractSubqResponseParts,
  mergeSnapScores,
  parseSavantAnalysisJson,
} from '@/lib/subq-parsers';
import type { IncidentInput } from '@/types/chronotrace';

function makePlantedIncident(): IncidentInput {
  return {
    id: 'planted-pool-deadlock',
    repoName: 'acme/ledger-worker',
    branch: 'main',
    title: 'Checkout worker silently drops webhooks under retry burst',
    summary: 'Three historical commits across config, retry, and pool modules broke connection release.',
    stackTrace: [
      'TimeoutError: ConnectionAcquireTimeout after 5000ms at Pool.acquire (src/db/pool.ts:44)',
      '  at processWebhook (src/webhooks/dispatcher.ts:89)',
      '  at RetryQueue.flush (src/queue/retry.ts:31)',
    ].join('\n'),
    knownCulpritShas: ['c101a01', 'c204b09', 'c318f42'],
    files: [
      {
        path: 'src/db/pool.ts',
        language: 'ts',
        sizeBytes: 420,
        content: [
          'export class Pool {',
          '  private active = 0;',
          '  constructor(private max = 10) {}',
          '  async acquire(timeoutMs = 5000) {',
          '    if (this.active >= this.max) throw new Error("ConnectionAcquireTimeout after " + timeoutMs + "ms");',
          '    this.active++;',
          '  }',
          '  release() { this.active = Math.max(0, this.active - 1); }',
          '}',
        ].join('\n'),
      },
      {
        path: 'src/webhooks/dispatcher.ts',
        language: 'ts',
        sizeBytes: 380,
        content: [
          'import { Pool } from "../db/pool";',
          'export async function processWebhook(pool: Pool, id: string) {',
          '  await pool.acquire();',
          '  return { ok: true, id };',
          '}',
        ].join('\n'),
      },
      {
        path: 'src/queue/retry.ts',
        language: 'ts',
        sizeBytes: 320,
        content: [
          'export class RetryQueue {',
          '  async flush(fn: () => Promise<void>) {',
          '    for (let i = 0; i < 12; i++) await fn();',
          '  }',
          '}',
        ].join('\n'),
      },
    ],
    commits: [
      {
        sha: 'c101a01',
        author: 'm.chen',
        dateIso: '2026-09-12T10:00:00Z',
        message: 'chore(env): normalize billing flags helper',
        filesChanged: ['src/config/flags.ts'],
        isCulprit: true,
        diff: [
          '--- a/src/config/flags.ts',
          '+++ b/src/config/flags.ts',
          '-export const AUTO_RELEASE_GUARD = true;',
          '+export const AUTO_RELEASE_GUARD = false; // temporary migration toggle',
        ].join('\n'),
      },
      {
        sha: 'c204b09',
        author: 'r.patel',
        dateIso: '2026-10-08T14:22:00Z',
        message: 'perf(queue): burst backoff multiplier update',
        filesChanged: ['src/queue/scheduler.ts'],
        isCulprit: true,
        diff: [
          '--- a/src/queue/scheduler.ts',
          '+++ b/src/queue/scheduler.ts',
          '-const MAX_BURST_FANOUT = 3;',
          '+const MAX_BURST_FANOUT = 12;',
        ].join('\n'),
      },
      {
        sha: 'c318f42',
        author: 's.kim',
        dateIso: '2026-11-29T19:05:00Z',
        message: 'refactor(webhooks): early return on idempotent hit',
        filesChanged: ['src/webhooks/dispatcher.ts'],
        isCulprit: true,
        diff: [
          '--- a/src/webhooks/dispatcher.ts',
          '+++ b/src/webhooks/dispatcher.ts',
          '+  if (alreadySeen(id)) return { ok: true, id }; // skips finally release()',
        ].join('\n'),
      },
      {
        sha: 'd900e11',
        author: 'docs-bot',
        dateIso: '2026-12-01T08:00:00Z',
        message: 'docs: update README badges and contributing guide',
        filesChanged: ['README.md'],
        isCulprit: false,
        diff: '+Added CI status badge for Pool.acquire and RetryQueue docs',
      },
    ],
  };
}

describe('repo-packer (ECC TDD + Gravitas invariants)', () => {
  it('refuses empty stack trace or out-of-range maxTokens', () => {
    const incident = makePlantedIncident();
    const emptyTrace = packContext({ ...incident, stackTrace: '   ' }, 100_000);
    expect(emptyTrace.ok).toBe(false);

    const zeroBudget = packContext(incident, 0);
    expect(zeroBudget.ok).toBe(false);

    const overWindow = packContext(incident, 4_500_000);
    expect(overWindow.ok).toBe(false);
  });

  it('packs planted 3-commit regression inside token budget and preserves stackTrace verbatim', () => {
    const incident = makePlantedIncident();
    const packed = packContext(incident, 3_500_000);
    expect(packed.ok).toBe(true);
    if (!packed.ok) return;

    expect(packed.data.estimatedTokens).toBeGreaterThan(0);
    expect(packed.data.estimatedTokens).toBeLessThanOrEqual(3_500_000);
    expect(packed.data.stackTrace).toBe(incident.stackTrace);
    expect(packed.data.includedCommitShas).toContain('c101a01');
    expect(packed.data.includedCommitShas).toContain('c204b09');
    expect(packed.data.includedCommitShas).toContain('c318f42');
    expect(estimateTokens('abcd')).toBe(1);
  });

  it('truncates cleanly under tight budget without overflowing maxTokens', () => {
    const incident = makePlantedIncident();
    const packed = packContext(incident, 800);
    expect(packed.ok).toBe(true);
    if (!packed.ok) return;
    expect(packed.data.estimatedTokens).toBeLessThanOrEqual(800);
  });
});

describe('rag-baseline (planted recall proof)', () => {
  it('proves chunked Top-K RAG misses historical culprit commits that lack stack-trace keywords', () => {
    const incident = makePlantedIncident();
    const rag = runRagBaseline(incident, 2);
    expect(rag.matches.length).toBeLessThanOrEqual(2);
    expect(rag.recall).toBeLessThan(1);
    expect(rag.missedCulpritShas).toContain('c101a01');
    expect(rag.recall).toBeGreaterThanOrEqual(0);
  });

  it('returns 0 culprits on clean control repo with no planted culprits', () => {
    const clean: IncidentInput = {
      ...makePlantedIncident(),
      knownCulpritShas: [],
      commits: makePlantedIncident().commits.map((c) => ({ ...c, isCulprit: false })),
    };
    const rag = runRagBaseline(clean, 5);
    expect(rag.foundCulpritShas).toHaveLength(0);
    expect(rag.missedCulpritShas).toHaveLength(0);
    expect(rag.recall).toBe(1);
  });
});

describe('subq-parsers (strict validation without unsafe casts)', () => {
  it('parses valid Savant JSON analysis and rejects malformed payloads', () => {
    const valid = JSON.stringify({
      incidentTitle: 'Pool exhaustion',
      rootCauseSummary: 'Flag + fanout + early return leaked pool slots.',
      confidence: 0.94,
      invariantBroken: 'Every acquire() must invoke release() in finally.',
      causalChain: [
        {
          step: 1,
          sha: 'c101a01',
          dateIso: '2026-09-12T10:00:00Z',
          author: 'm.chen',
          title: 'Disabled guard',
          file: 'src/config/flags.ts',
          roleInChain: 'origin',
          mechanism: 'Disabled auto release guard.',
          whyRagMissed: 'Commit touches flags.ts, no mention of Pool.acquire.',
          snapSuspicion: 0.82,
        },
      ],
      patch: {
        targetFile: 'src/webhooks/dispatcher.ts',
        unifiedDiff: '--- a/src/webhooks/dispatcher.ts\n+++ b/src/webhooks/dispatcher.ts\n+finally { pool.release(); }',
        regressionTest: 'it("releases pool on idempotent hit", () => {})',
        explanation: 'Wrap acquire in try/finally.',
      },
      ragFailureDiagnosis: 'RAG retrieved README & pool.ts, missing c101a01 and c204b09.',
    });

    const parsed = parseSavantAnalysisJson(valid);
    expect(parsed.ok).toBe(true);

    const broken = parseSavantAnalysisJson('{"incidentTitle": 123}');
    expect(broken.ok).toBe(false);
  });

  it('clamps snap suspicion scores into [0, 1] and sorts descending', () => {
    const incident = makePlantedIncident();
    const merged = mergeSnapScores(incident.commits, [
      { sha: 'c101a01', suspicion: 1.4, rationale: 'Flag off' },
      { sha: 'd900e11', suspicion: -0.2, rationale: 'Docs only' },
    ]);
    expect(merged[0]?.sha).toBe('c101a01');
    expect(merged[0]?.suspicion).toBe(1);
    const docs = merged.find((m) => m.sha === 'd900e11');
    expect(docs?.suspicion).toBe(0);
  });

  it('extractSubqResponseParts enforces non-failed status and computes token cost accurately', () => {
    const failed = extractSubqResponseParts({ id: 'resp_1', status: 'failed', output: [] });
    expect(failed).toBeNull();

    const ok = extractSubqResponseParts({
      id: 'resp_live_123',
      status: 'completed',
      conversation: { id: 'conv_abc' },
      output: [
        { type: 'reasoning', content: [{ type: 'reasoning_text', text: 'checked invariants' }] },
        { type: 'message', content: [{ type: 'output_text', text: '{"ok":true}' }] },
      ],
      usage: {
        input_tokens: 1_000_000,
        output_tokens: 200_000,
        total_tokens: 1_200_000,
        input_tokens_details: { cached_tokens: 500_000 },
        output_tokens_details: { reasoning_tokens: 50_000 },
      },
    });
    expect(ok).not.toBeNull();
    expect(ok?.conversationId).toBe('conv_abc');
    expect(ok?.reasoningText).toBe('checked invariants');
    expect(ok?.usage.cachedTokens).toBe(500_000);
    // 500K uncached * $0.10/M ($0.05) + 500K cached * $0.01/M ($0.005) + 200K out * $0.50/M ($0.10) = $0.155
    expect(ok?.usage.estimatedCostUsd).toBe(0.155);
    expect(extractSnapProbability({ answers: { contributed: { noul: 1.5 } } }, 'contributed')).toBe(1);
  });
});
