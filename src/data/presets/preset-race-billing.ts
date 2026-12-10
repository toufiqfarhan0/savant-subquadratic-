import { buildNoiseCommits } from './noise-commits';
import type { IncidentInput } from '@/types/chronotrace';

export const PRESET_RACE_BILLING: IncidentInput = {
  id: 'double-credit-refund-race',
  repoName: 'pulse/credits-engine',
  branch: 'main',
  title: 'Concurrent refund + usage debit causes negative ledger balance',
  summary:
    'Ledger invariant violation (balance < 0) appears only under simultaneous refund and usage settlement. Three commits over 6 weeks removed optimistic locking, relaxed floor clamp, and split transaction scope.',
  stackTrace: [
    'LedgerInvariantError: NegativeBalanceError balance=-420 cents for account=acct_7721 at assertPositiveLedger (src/ledger/invariants.ts:19)',
    '  at applyCreditMutation (src/ledger/mutations.ts:64)',
    '  at RefundService.issuePartialRefund (src/refunds/service.ts:47)',
  ].join('\n'),
  knownCulpritShas: ['11b4a90', '44d9c21', '78e2f15'],
  files: [
    {
      path: 'src/ledger/invariants.ts',
      language: 'ts',
      sizeBytes: 260,
      content: `export function assertPositiveLedger(accountId: string, balanceCents: number): void {
  if (balanceCents < 0) {
    throw new Error(\`NegativeBalanceError balance=\${balanceCents} cents for account=\${accountId}\`);
  }
}`,
    },
    {
      path: 'src/ledger/store.ts',
      language: 'ts',
      sizeBytes: 380,
      content: `export interface LedgerRow {
  accountId: string;
  balanceCents: number;
  version: number;
}

export const ALLOW_OVERDRAFT_SETTLEMENT = true;`,
    },
    {
      path: 'src/ledger/mutations.ts',
      language: 'ts',
      sizeBytes: 560,
      content: `import { assertPositiveLedger } from './invariants';
import { ALLOW_OVERDRAFT_SETTLEMENT, type LedgerRow } from './store';

export async function applyCreditMutation(
  row: LedgerRow,
  deltaCents: number,
  saveRow: (next: LedgerRow) => Promise<void>,
): Promise<LedgerRow> {
  const nextBalance = row.balanceCents + deltaCents;
  if (!ALLOW_OVERDRAFT_SETTLEMENT && nextBalance < 0) {
    throw new Error('Insufficient credits');
  }
  const updated: LedgerRow = { ...row, balanceCents: nextBalance, version: row.version + 1 };
  await saveRow(updated);
  assertPositiveLedger(row.accountId, updated.balanceCents);
  return updated;
}`,
    },
    {
      path: 'src/refunds/service.ts',
      language: 'ts',
      sizeBytes: 420,
      content: `import { applyCreditMutation } from '../ledger/mutations';
import type { LedgerRow } from '../ledger/store';

export class RefundService {
  async issuePartialRefund(row: LedgerRow, amountCents: number, saveRow: (r: LedgerRow) => Promise<void>) {
    // Runs outside usage debit lock
    return applyCreditMutation(row, -Math.abs(amountCents), saveRow);
  }
}`,
    },
  ],
  commits: [
    ...buildNoiseCommits('c3', 24),
    {
      sha: '11b4a90',
      author: 'h.garcia',
      dateIso: '2026-10-20T08:30:00Z',
      message: 'chore(ledger): enable temporary overdraft flag for enterprise invoice sync',
      filesChanged: ['src/ledger/store.ts'],
      isCulprit: true,
      diff: `--- a/src/ledger/store.ts
+++ b/src/ledger/store.ts
-export const ALLOW_OVERDRAFT_SETTLEMENT = false;
+export const ALLOW_OVERDRAFT_SETTLEMENT = true;`,
    },
    {
      sha: '44d9c21',
      author: 'v.mehta',
      dateIso: '2026-11-19T15:10:00Z',
      message: 'perf(db): remove version check in saveRow to reduce write contention',
      filesChanged: ['src/ledger/mutations.ts'],
      isCulprit: true,
      diff: `--- a/src/ledger/mutations.ts
+++ b/src/ledger/mutations.ts
-  await saveRowWithVersionCheck(updated, row.version);
+  await saveRow(updated);`,
    },
    {
      sha: '78e2f15',
      author: 'n.brooks',
      dateIso: '2026-12-07T20:44:00Z',
      message: 'feat(refunds): decouple partial refund handler from debit mutex',
      filesChanged: ['src/refunds/service.ts'],
      isCulprit: true,
      diff: `--- a/src/refunds/service.ts
+++ b/src/refunds/service.ts
-  return withAccountMutex(row.accountId, () => applyCreditMutation(row, -Math.abs(amountCents), saveRow));
+  return applyCreditMutation(row, -Math.abs(amountCents), saveRow);`,
    },
  ],
};
