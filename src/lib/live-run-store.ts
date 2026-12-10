import type { TraceRunResult } from '@/types/chronotrace';

declare global {
  var __chronotraceLiveRuns: Map<string, TraceRunResult> | undefined;
}

const MAX_STORED_RUNS = 24;

function getStore(): Map<string, TraceRunResult> {
  if (!globalThis.__chronotraceLiveRuns) {
    globalThis.__chronotraceLiveRuns = new Map<string, TraceRunResult>();
  }
  return globalThis.__chronotraceLiveRuns;
}

export function recordLiveRun(result: TraceRunResult): void {
  if (result.mode !== 'live-subq') return;
  const store = getStore();
  const key = result.presetId === 'custom-github' ? `github:${result.repoName}` : result.presetId;
  if (store.has(key)) {
    store.delete(key);
  }
  store.set(key, result);
  while (store.size > MAX_STORED_RUNS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

export function getRecordedLiveRun(key: string): TraceRunResult | null {
  return getStore().get(key) ?? null;
}

export function getLatestLiveRun(): TraceRunResult | null {
  const store = getStore();
  let latest: TraceRunResult | null = null;
  for (const val of store.values()) {
    latest = val;
  }
  return latest;
}
