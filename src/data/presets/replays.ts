import type { SavantCausalAnalysis, SnapCommitScore } from '@/types/chronotrace';

export interface PresetReplay {
  analysis: SavantCausalAnalysis;
  snapScores: SnapCommitScore[];
  reasoningSummary: string;
}

export const PRESET_REPLAYS: Record<string, PresetReplay> = {
  'stripe-webhook-pool-deadlock': {
    reasoningSummary:
      'Cross-referenced runtime-flags.ts (9a41c02), retry-worker.ts (b72e118), and dispatcher.ts (f30d98a) across 29 commits. All three changes interact to permanently exhaust ConnectionPool(16) on duplicate retry bursts.',
    snapScores: [
      { sha: 'f30d98a', suspicion: 0.96, rationale: 'Early return before finally release() leaks lease' },
      { sha: '9a41c02', suspicion: 0.89, rationale: 'Disables watchdog reaper in runtime-flags.ts' },
      { sha: 'b72e118', suspicion: 0.78, rationale: 'Raises MAX_BURST_FANOUT above pool size (24 > 16)' },
    ],
    analysis: {
      incidentTitle: 'Multi-Commit Connection Pool Exhaustion via Unreleased Duplicate Leases',
      rootCauseSummary:
        'Three commits across 10 weeks broke connection pool safety: 9a41c02 disabled strictCleanupGuard, b72e118 raised RetryWorker burst fanout from 4 to 24 (> pool max 16), and f30d98a added an early return in dispatchWebhookEvent before try/finally, leaking a lease on every duplicate webhook.',
      confidence: 0.96,
      invariantBroken: 'Every ConnectionPool.acquire() call must reach pool.release(lease) on all return paths.',
      causalChain: [
        {
          step: 1,
          sha: '9a41c02',
          dateIso: '2026-09-18T11:14:00Z',
          author: 'm.chen',
          title: 'Disabled watchdog lease reaper',
          file: 'src/config/runtime-flags.ts',
          roleInChain: 'origin',
          mechanism: 'Set strictCleanupGuard = false, removing the automatic timeout lease recovery safety net.',
          whyRagMissed: 'Commit only touches runtime-flags.ts and mentions "postgres 17 migration": zero lexical overlap with ConnectionAcquireTimeout or dispatcher.ts.',
          snapSuspicion: 0.89,
        },
        {
          step: 2,
          sha: 'b72e118',
          dateIso: '2026-10-29T16:40:00Z',
          author: 'r.patel',
          title: 'Raised queue burst fanout past pool cap',
          file: 'src/queue/retry-worker.ts',
          roleInChain: 'amplifier',
          mechanism: 'Increased MAX_BURST_FANOUT from 4 to 24 against a 16-connection pool, amplifying leak velocity.',
          whyRagMissed: 'Touches MAX_BURST_FANOUT for Black Friday performance; does not reference ConnectionPool.acquire.',
          snapSuspicion: 0.78,
        },
        {
          step: 3,
          sha: 'f30d98a',
          dateIso: '2026-12-03T21:08:00Z',
          author: 's.kim',
          title: 'Early return on duplicate event before try/finally',
          file: 'src/webhooks/dispatcher.ts',
          roleInChain: 'trigger',
          mechanism: 'Acquires lease before checking hasProcessedEvent(eventId) and returns early without releasing.',
          whyRagMissed: 'Appears safe in isolation without seeing that strictCleanupGuard is false and fanout exceeds 16.',
          snapSuspicion: 0.96,
        },
      ],
      patch: {
        targetFile: 'src/webhooks/dispatcher.ts',
        unifiedDiff: `--- a/src/webhooks/dispatcher.ts
+++ b/src/webhooks/dispatcher.ts
@@ -5,10 +5,10 @@ export async function dispatchWebhookEvent(
   eventId: string,
   payload: Record<string, unknown>,
 ): Promise<{ status: 'processed' | 'duplicate' }> {
-  const lease = await pool.acquire(5000);
   if (hasProcessedEvent(eventId)) {
     return { status: 'duplicate' };
   }
+  const lease = await pool.acquire(5000);
   try {
     await persistAuditRecord(lease.id, eventId, payload);`,
        regressionTest: `it('does not leak pool leases on duplicate webhook bursts', async () => {
  const pool = new ConnectionPool(2);
  await dispatchWebhookEvent(pool, 'evt_1', {});
  for (let i = 0; i < 20; i++) {
    const res = await dispatchWebhookEvent(pool, 'evt_1', {});
    expect(res.status).toBe('duplicate');
  }
  await expect(pool.acquire(50)).resolves.toBeDefined();
});`,
        explanation:
          'Check idempotency before acquiring a pool lease so duplicate retries never allocate or leak connections.',
      },
      ragFailureDiagnosis:
        'Chunked BM25 RAG matched the error string "ConnectionAcquireTimeout" inside pool.ts and docs/runbook.md, missing 9a41c02 (runtime-flags.ts) and b72e118 (MAX_BURST_FANOUT) completely because neither commit shares stack-trace keywords.',
    },
  },
  'multi-tenant-cache-bleed': {
    reasoningSummary:
      'Traced header lookup change (c41e09d), cache key tenant removal (d882a10), and authenticated route caching (e91f003) across edge/cache/routes modules.',
    snapScores: [
      { sha: 'd882a10', suspicion: 0.95, rationale: 'Removed tenantId from buildRouteCacheKey' },
      { sha: 'e91f003', suspicion: 0.91, rationale: 'Enabled shared edgeCache on authenticated billing route' },
      { sha: 'c41e09d', suspicion: 0.72, rationale: 'Dropped x-org-id fallback causing default-public collision' },
    ],
    analysis: {
      incidentTitle: 'Cross-Tenant Edge Cache Poisoning from Unscoped Cache Key',
      rootCauseSummary:
        'c41e09d dropped x-org-id fallback, d882a10 removed tenantId from buildRouteCacheKey, and e91f003 enabled in-memory edgeCache on /billing/banner, serving one org billing payload to another org with the same locale.',
      confidence: 0.95,
      invariantBroken: 'Authenticated route cache keys must include the authenticated sessionOrgId.',
      causalChain: [
        {
          step: 1,
          sha: 'c41e09d',
          dateIso: '2026-10-02T09:15:00Z',
          author: 'j.alvarez',
          title: 'Removed x-org-id header fallback',
          file: 'src/edge/headers.ts',
          roleInChain: 'origin',
          mechanism: 'Requests with x-org-id only now resolve to default-public.',
          whyRagMissed: 'Modifies edge/headers.ts without referencing TenantMismatchError or billing.',
          snapSuspicion: 0.72,
        },
        {
          step: 2,
          sha: 'd882a10',
          dateIso: '2026-11-11T13:45:00Z',
          author: 'p.nair',
          title: 'Dropped tenantId from cache key',
          file: 'src/cache/key-builder.ts',
          roleInChain: 'amplifier',
          mechanism: 'buildRouteCacheKey now keys exclusively on path + locale across all organizations.',
          whyRagMissed: 'Lives in key-builder.ts; commit message discusses cache hit ratio.',
          snapSuspicion: 0.95,
        },
        {
          step: 3,
          sha: 'e91f003',
          dateIso: '2026-12-06T18:30:00Z',
          author: 'k.holt',
          title: 'Enabled edgeCache on authenticated billing route',
          file: 'src/routes/billing.ts',
          roleInChain: 'trigger',
          mechanism: 'Writes org-specific response into globally shared v2:/billing/banner:en key.',
          whyRagMissed: 'Requires linking key-builder.ts signature change to billing.ts usage.',
          snapSuspicion: 0.91,
        },
      ],
      patch: {
        targetFile: 'src/routes/billing.ts',
        unifiedDiff: `--- a/src/routes/billing.ts
+++ b/src/routes/billing.ts
-  const key = buildRouteCacheKey('/billing/banner', headers['accept-language'] ?? 'en');
+  const key = \`\${sessionOrgId}:\${buildRouteCacheKey('/billing/banner', headers['accept-language'] ?? 'en')}\`;`,
        regressionTest: `it('isolates cached billing banners per sessionOrgId', async () => {
  await resolveBillingBanner({}, 'org_1042');
  const second = await resolveBillingBanner({}, 'org_9918');
  expect(second.orgId).toBe('org_9918');
});`,
        explanation: 'Namespace the billing banner cache key by sessionOrgId so tenant caches never collide.',
      },
      ragFailureDiagnosis:
        'Top-K RAG focused on assertTenantBoundary in guard.ts and missed historical commits c41e09d and d882a10 in headers.ts and key-builder.ts.',
    },
  },
  'double-credit-refund-race': {
    reasoningSummary:
      'Linked overdraft flag change (11b4a90), optimistic lock removal (44d9c21), and refund mutex bypass (78e2f15) into negative ledger balance.',
    snapScores: [
      { sha: '78e2f15', suspicion: 0.94, rationale: 'Removed account mutex around partial refund' },
      { sha: '11b4a90', suspicion: 0.87, rationale: 'Enabled ALLOW_OVERDRAFT_SETTLEMENT globally' },
      { sha: '44d9c21', suspicion: 0.84, rationale: 'Dropped optimistic version check in saveRow' },
    ],
    analysis: {
      incidentTitle: 'Negative Ledger Balance from Concurrent Refund + Unchecked Overdraft',
      rootCauseSummary:
        '11b4a90 enabled ALLOW_OVERDRAFT_SETTLEMENT, 44d9c21 removed optimistic version locking in applyCreditMutation, and 78e2f15 removed the per-account mutex in RefundService, allowing concurrent debits to drive balanceCents below zero.',
      confidence: 0.94,
      invariantBroken: 'Account balanceCents must remain >= 0 across concurrent debits and refunds.',
      causalChain: [
        {
          step: 1,
          sha: '11b4a90',
          dateIso: '2026-10-20T08:30:00Z',
          author: 'h.garcia',
          title: 'Turned on ALLOW_OVERDRAFT_SETTLEMENT',
          file: 'src/ledger/store.ts',
          roleInChain: 'origin',
          mechanism: 'Disabled pre-write negative balance guard inside applyCreditMutation.',
          whyRagMissed: 'Store flag commit mentions invoice sync, not NegativeBalanceError.',
          snapSuspicion: 0.87,
        },
        {
          step: 2,
          sha: '44d9c21',
          dateIso: '2026-11-19T15:10:00Z',
          author: 'v.mehta',
          title: 'Removed optimistic version check',
          file: 'src/ledger/mutations.ts',
          roleInChain: 'amplifier',
          mechanism: 'Replaced saveRowWithVersionCheck with blind saveRow overwrite.',
          whyRagMissed: 'Performance diff on saveRow does not name RefundService.',
          snapSuspicion: 0.84,
        },
        {
          step: 3,
          sha: '78e2f15',
          dateIso: '2026-12-07T20:44:00Z',
          author: 'n.brooks',
          title: 'Bypassed account mutex on partial refunds',
          file: 'src/refunds/service.ts',
          roleInChain: 'trigger',
          mechanism: 'Allows partial refund and usage debit to race on stale LedgerRow balance.',
          whyRagMissed: 'Appears harmless unless combined with 11b4a90 and 44d9c21.',
          snapSuspicion: 0.94,
        },
      ],
      patch: {
        targetFile: 'src/ledger/mutations.ts',
        unifiedDiff: `--- a/src/ledger/mutations.ts
+++ b/src/ledger/mutations.ts
   const nextBalance = row.balanceCents + deltaCents;
-  if (!ALLOW_OVERDRAFT_SETTLEMENT && nextBalance < 0) {
+  if (nextBalance < 0) {
     throw new Error('Insufficient credits');
   }`,
        regressionTest: `it('prevents negative ledger balance even when overdraft flag is toggled', async () => {
  await expect(applyCreditMutation({ accountId: 'a1', balanceCents: 100, version: 1 }, -200, async () => {})).rejects.toThrow('Insufficient credits');
});`,
        explanation: 'Enforce non-negative balance invariant unconditionally before persisting ledger mutations.',
      },
      ragFailureDiagnosis:
        'RAG matched invariants.ts and service.ts but missed 11b4a90 (store.ts overdraft flag) and 44d9c21 (version check removal).',
    },
  },
};
