import { buildNoiseCommits } from './noise-commits';
import type { IncidentInput } from '@/types/chronotrace';

export const PRESET_POOL_LEAK: IncidentInput = {
  id: 'stripe-webhook-pool-deadlock',
  repoName: 'acme/checkout-relay',
  branch: 'main',
  title: 'Checkout webhook pool deadlocks 14 minutes after burst retries',
  summary:
    'Production workers stall with ConnectionAcquireTimeout under traffic spikes. Three commits over 10 weeks—flag toggle, queue fanout bump, and idempotent early return—silently conspired to leak connections.',
  stackTrace: [
    'TimeoutError: ConnectionAcquireTimeout after 5000ms at ConnectionPool.acquire (src/db/pool.ts:48)',
    '  at dispatchWebhookEvent (src/webhooks/dispatcher.ts:94)',
    '  at RetryWorker.processBatch (src/queue/retry-worker.ts:61)',
    '  at async runTick (src/worker.ts:27)',
  ].join('\n'),
  knownCulpritShas: ['9a41c02', 'b72e118', 'f30d98a'],
  files: [
    {
      path: 'src/config/runtime-flags.ts',
      language: 'ts',
      sizeBytes: 380,
      content: `export interface RuntimeFlags {
  strictCleanupGuard: boolean;
  webhookIdempotencyWindowSec: number;
}

export const RUNTIME_FLAGS: RuntimeFlags = {
  strictCleanupGuard: false,
  webhookIdempotencyWindowSec: 600,
};`,
    },
    {
      path: 'src/db/pool.ts',
      language: 'ts',
      sizeBytes: 910,
      content: `import { RUNTIME_FLAGS } from '../config/runtime-flags';

export interface Lease {
  id: string;
  released: boolean;
}

export class ConnectionPool {
  private active = 0;
  private readonly maxConnections: number;

  constructor(maxConnections = 16) {
    this.maxConnections = maxConnections;
  }

  async acquire(timeoutMs = 5000): Promise<Lease> {
    if (this.active >= this.maxConnections) {
      throw new Error(\`ConnectionAcquireTimeout after \${timeoutMs}ms\`);
    }
    this.active += 1;
    const lease: Lease = { id: \`lease_\${this.active}\`, released: false };
    if (RUNTIME_FLAGS.strictCleanupGuard) {
      setTimeout(() => {
        if (!lease.released) this.release(lease);
      }, timeoutMs);
    }
    return lease;
  }

  release(lease: Lease): void {
    if (lease.released) return;
    lease.released = true;
    this.active = Math.max(0, this.active - 1);
  }
}`,
    },
    {
      path: 'src/webhooks/idempotency.ts',
      language: 'ts',
      sizeBytes: 320,
      content: `const seenKeys = new Set<string>();

export function hasProcessedEvent(eventId: string): boolean {
  return seenKeys.has(eventId);
}

export function markEventProcessed(eventId: string): void {
  seenKeys.add(eventId);
}`,
    },
    {
      path: 'src/webhooks/dispatcher.ts',
      language: 'ts',
      sizeBytes: 640,
      content: `import { ConnectionPool } from '../db/pool';
import { hasProcessedEvent, markEventProcessed } from './idempotency';

export async function dispatchWebhookEvent(
  pool: ConnectionPool,
  eventId: string,
  payload: Record<string, unknown>,
): Promise<{ status: 'processed' | 'duplicate' }> {
  const lease = await pool.acquire(5000);
  if (hasProcessedEvent(eventId)) {
    return { status: 'duplicate' };
  }
  try {
    await persistAuditRecord(lease.id, eventId, payload);
    markEventProcessed(eventId);
    return { status: 'processed' };
  } finally {
    pool.release(lease);
  }
}

async function persistAuditRecord(_leaseId: string, _eventId: string, _payload: Record<string, unknown>) {
  return Promise.resolve();
}`,
    },
    {
      path: 'src/queue/retry-worker.ts',
      language: 'ts',
      sizeBytes: 510,
      content: `import { ConnectionPool } from '../db/pool';
import { dispatchWebhookEvent } from '../webhooks/dispatcher';

export const MAX_BURST_FANOUT = 24;

export class RetryWorker {
  constructor(private readonly pool: ConnectionPool) {}

  async processBatch(events: Array<{ id: string; payload: Record<string, unknown> }>) {
    const slice = events.slice(0, MAX_BURST_FANOUT);
    await Promise.all(slice.map((ev) => dispatchWebhookEvent(this.pool, ev.id, ev.payload)));
  }
}`,
    },
    {
      path: 'src/worker.ts',
      language: 'ts',
      sizeBytes: 310,
      content: `import { ConnectionPool } from './db/pool';
import { RetryWorker } from './queue/retry-worker';

export async function runTick(events: Array<{ id: string; payload: Record<string, unknown> }>) {
  const pool = new ConnectionPool(16);
  const worker = new RetryWorker(pool);
  await worker.processBatch(events);
}`,
    },
  ],
  commits: [
    ...buildNoiseCommits('a1', 26),
    {
      sha: '9a41c02',
      author: 'm.chen',
      dateIso: '2026-09-18T11:14:00Z',
      message: 'chore(flags): turn off watchdog reaper during postgres 17 migration',
      filesChanged: ['src/config/runtime-flags.ts'],
      isCulprit: true,
      diff: `--- a/src/config/runtime-flags.ts
+++ b/src/config/runtime-flags.ts
 export const RUNTIME_FLAGS: RuntimeFlags = {
-  strictCleanupGuard: true,
+  strictCleanupGuard: false,
   webhookIdempotencyWindowSec: 600,
 };`,
    },
    {
      sha: 'b72e118',
      author: 'r.patel',
      dateIso: '2026-10-29T16:40:00Z',
      message: 'perf(queue): increase parallel fanout batch from 4 to 24 for Black Friday',
      filesChanged: ['src/queue/retry-worker.ts'],
      isCulprit: true,
      diff: `--- a/src/queue/retry-worker.ts
+++ b/src/queue/retry-worker.ts
-export const MAX_BURST_FANOUT = 4;
+export const MAX_BURST_FANOUT = 24;`,
    },
    {
      sha: 'f30d98a',
      author: 's.kim',
      dateIso: '2026-12-03T21:08:00Z',
      message: 'fix(webhooks): short-circuit duplicate delivery before db write',
      filesChanged: ['src/webhooks/dispatcher.ts'],
      isCulprit: true,
      diff: `--- a/src/webhooks/dispatcher.ts
+++ b/src/webhooks/dispatcher.ts
   const lease = await pool.acquire(5000);
+  if (hasProcessedEvent(eventId)) {
+    return { status: 'duplicate' };
+  }
   try {`,
    },
  ],
};
