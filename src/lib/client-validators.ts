import type { FollowUpAnswer, TraceRunResult } from '@/types/chronotrace';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function readJsonResponseSafe(
  res: Response,
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  let rawText = '';
  try {
    rawText = await res.text();
  } catch (err) {
    return {
      ok: false,
      error: `Failed to read response (${res.status}): ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  let parsed: unknown = null;
  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        error: `Server returned non-JSON payload (HTTP ${res.status}).`,
      };
    }
  }

  if (!res.ok) {
    const serverMsg =
      isRecord(parsed) && typeof parsed.error === 'string'
        ? parsed.error
        : `Request failed with HTTP ${res.status}.`;
    return { ok: false, error: serverMsg };
  }

  return { ok: true, data: parsed };
}

export function isTraceRunResult(value: unknown): value is TraceRunResult {
  if (!isRecord(value)) return false;
  return (
    (value.mode === 'live-subq' || value.mode === 'cached-replay') &&
    typeof value.responseId === 'string' &&
    typeof value.repoName === 'string' &&
    isRecord(value.packedStats) &&
    Array.isArray(value.snapScores) &&
    isRecord(value.analysis) &&
    Array.isArray(value.analysis.causalChain) &&
    isRecord(value.ragBaseline) &&
    isRecord(value.usage)
  );
}

export function isFollowUpAnswer(value: unknown): value is FollowUpAnswer {
  if (!isRecord(value)) return false;
  return (
    (value.mode === 'live-subq' || value.mode === 'cached-replay') &&
    typeof value.responseId === 'string' &&
    typeof value.answer === 'string' &&
    isRecord(value.usage)
  );
}
