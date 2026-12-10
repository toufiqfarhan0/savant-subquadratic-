import {
  extractSnapProbability,
  extractSubqResponseParts,
  mergeSnapScores,
  parseSavantAnalysisJson,
} from '@/lib/subq-parsers';
import type {
  CommitEntry,
  DomainResult,
  FollowUpAnswer,
  PackedContext,
  SavantCausalAnalysis,
  SavantUsageMetrics,
  SnapCommitScore,
} from '@/types/chronotrace';

const DEFAULT_BASE_URL = 'https://api.subq.ai/v1';
const SNAP_CONCURRENCY = 10;

export function getSubqConfig(): { apiKey: string; baseUrl: string } | null {
  const apiKey = process.env.SUBQ_API_KEY?.trim() ?? '';
  if (
    apiKey.length === 0 ||
    apiKey === 'sk-proj-your-subq-api-key-here' ||
    apiKey.includes('your-subq-api-key')
  ) {
    return null;
  }

  const rawBase = (process.env.SUBQ_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, '');
  try {
    const parsedUrl = new URL(rawBase);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return null;
    }
    if (
      process.env.NODE_ENV === 'production' &&
      parsedUrl.protocol !== 'https:' &&
      parsedUrl.hostname !== 'localhost' &&
      parsedUrl.hostname !== '127.0.0.1'
    ) {
      return null;
    }
    return { apiKey, baseUrl: parsedUrl.toString().replace(/\/$/, '') };
  } catch {
    return null;
  }
}

function sanitizeSubqHttpError(service: string, status: number): string {
  if (status === 401 || status === 403) {
    return `${service} rejected credentials (HTTP ${status}). Verify SUBQ_API_KEY.`;
  }
  if (status === 429) {
    return `${service} rate limit exceeded (HTTP 429). Retry shortly.`;
  }
  if (status >= 500) {
    return `${service} upstream service error (HTTP ${status}).`;
  }
  return `${service} request rejected (HTTP ${status}).`;
}

const CAUSAL_ANALYSIS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'incidentTitle',
    'rootCauseSummary',
    'confidence',
    'invariantBroken',
    'causalChain',
    'patch',
    'ragFailureDiagnosis',
  ],
  properties: {
    incidentTitle: { type: 'string' },
    rootCauseSummary: { type: 'string' },
    confidence: { type: 'number' },
    invariantBroken: { type: 'string' },
    causalChain: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'step',
          'sha',
          'dateIso',
          'author',
          'title',
          'file',
          'roleInChain',
          'mechanism',
          'whyRagMissed',
          'snapSuspicion',
        ],
        properties: {
          step: { type: 'integer' },
          sha: { type: 'string' },
          dateIso: { type: 'string' },
          author: { type: 'string' },
          title: { type: 'string' },
          file: { type: 'string' },
          roleInChain: { type: 'string', enum: ['origin', 'amplifier', 'trigger'] },
          mechanism: { type: 'string' },
          whyRagMissed: { type: 'string' },
          snapSuspicion: { type: 'number' },
        },
      },
    },
    patch: {
      type: 'object',
      additionalProperties: false,
      required: ['targetFile', 'unifiedDiff', 'regressionTest', 'explanation'],
      properties: {
        targetFile: { type: 'string' },
        unifiedDiff: { type: 'string' },
        regressionTest: { type: 'string' },
        explanation: { type: 'string' },
      },
    },
    ragFailureDiagnosis: { type: 'string' },
  },
} as const;

export async function scoreCommitsWithSnap(
  commits: CommitEntry[],
  stackTrace: string,
  maxToScore: number = 35,
): Promise<DomainResult<SnapCommitScore[]>> {
  const config = getSubqConfig();
  if (!config) {
    return {
      ok: false,
      code: 'API_ERROR',
      error: 'SUBQ_API_KEY is not configured on the server.',
    };
  }

  const clampedMax = Math.min(100, Math.max(1, Math.floor(maxToScore)));
  const sortedNewestFirst = [...commits].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  const targets = sortedNewestFirst.slice(0, clampedMax);

  const scored: SnapCommitScore[] = [];
  let fatalAuthStatus: number | null = null;
  let successCount = 0;

  for (let i = 0; i < targets.length; i += SNAP_CONCURRENCY) {
    const batch = targets.slice(i, i + SNAP_CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (commit): Promise<SnapCommitScore | null> => {
        const stateText = [
          `FAILING STACK TRACE:\n${stackTrace.slice(0, 1200)}`,
          `COMMIT ${commit.sha} (${commit.dateIso}) by ${commit.author}: ${commit.message}`,
          `FILES: ${commit.filesChanged.join(', ')}`,
          `DIFF:\n${commit.diff.slice(0, 2500)}`,
        ].join('\n\n');

        try {
          const res = await fetch(`${config.baseUrl}/systemone`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${config.apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'subq-snap-1.3',
              state: stateText,
              questions: {
                contributed_to_incident: {
                  type: 'noul',
                  instructions:
                    'Could this commit plausibly participate in a multi-commit causal chain (flag/config shift, capacity/concurrency change, or missing cleanup) that produces the failing stack trace?',
                },
              },
            }),
            signal: AbortSignal.timeout(25_000),
          });

          if (res.status === 401 || res.status === 403) {
            fatalAuthStatus = res.status;
            return null;
          }

          if (!res.ok) {
            return {
              sha: commit.sha,
              suspicion: 0,
              rationale: `Snap HTTP ${res.status}`,
            };
          }

          const data: unknown = await res.json();
          successCount += 1;
          const suspicion = extractSnapProbability(data, 'contributed_to_incident');
          return {
            sha: commit.sha,
            suspicion,
            rationale:
              suspicion >= 0.7
                ? 'High causal suspicion flagged by SubQ Snap'
                : suspicion >= 0.35
                  ? 'Moderate contextual link flagged by SubQ Snap'
                  : 'Low direct suspicion from Snap pre-triage',
          };
        } catch (err) {
          const timedOut =
            err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
          return {
            sha: commit.sha,
            suspicion: 0,
            rationale: timedOut ? 'Snap triage timed out' : 'Snap triage network error',
          };
        }
      }),
    );

    if (fatalAuthStatus !== null) {
      return {
        ok: false,
        code: 'API_ERROR',
        error: sanitizeSubqHttpError('SubQ Snap', fatalAuthStatus),
      };
    }

    for (const item of results) {
      if (item) scored.push(item);
    }
  }

  if (targets.length > 0 && successCount === 0) {
    return {
      ok: false,
      code: 'API_ERROR',
      error: 'All SubQ Snap pre-triage requests failed; cannot proceed cleanly.',
    };
  }

  return { ok: true, data: mergeSnapScores(commits, scored) };
}

export async function analyzeWithSavant(
  packed: PackedContext,
  snapScores: SnapCommitScore[],
  reasoningEffort: 'low' | 'high' | 'max' = 'low',
): Promise<
  DomainResult<{
    responseId: string;
    conversationId: string;
    analysis: SavantCausalAnalysis;
    usage: SavantUsageMetrics;
    reasoningSummary: string;
  }>
> {
  const config = getSubqConfig();
  if (!config) {
    return {
      ok: false,
      code: 'API_ERROR',
      error: 'SUBQ_API_KEY is not configured on the server.',
    };
  }

  const snapHint = snapScores
    .slice(0, 10)
    .map((s) => `${s.sha}: suspicion=${s.suspicion.toFixed(2)} (${s.rationale})`)
    .join('\n');

  const fullUserInput = [
    `SNAP 1.3 PRE-TRIAGE SIGNALS:\n${snapHint}`,
    packed.contextBody,
    `Analyze the complete repository and full git commit history above in one unified pass. Return strictly matching JSON identifying the multi-commit causal chain, broken invariant, RAG blind spots, and targeted patch.`,
  ].join('\n\n');

  const startedAt = Date.now();
  try {
    const res = await fetch(`${config.baseUrl}/responses`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'subq-savant-1.4',
        instructions: packed.systemInstructions,
        input: fullUserInput,
        reasoning: { effort: reasoningEffort },
        max_output_tokens: 16000,
        store: true,
        text: {
          format: {
            type: 'json_schema',
            name: 'chronotrace_causal_analysis',
            strict: true,
            schema: CAUSAL_ANALYSIS_SCHEMA,
          },
        },
      }),
      signal: AbortSignal.timeout(240_000),
    });

    if (!res.ok) {
      await res.body?.cancel();
      return {
        ok: false,
        code: 'API_ERROR',
        error: sanitizeSubqHttpError('SubQ Savant', res.status),
      };
    }

    const payload: unknown = await res.json();
    const parts = extractSubqResponseParts(payload);
    if (!parts) {
      return {
        ok: false,
        code: 'PARSE_ERROR',
        error: 'Unexpected SubQ /v1/responses payload shape.',
      };
    }

    const parsed = parseSavantAnalysisJson(parts.outputText);
    if (!parsed.ok) {
      return parsed;
    }

    return {
      ok: true,
      data: {
        responseId: parts.id,
        conversationId: parts.conversationId,
        analysis: parsed.data,
        usage: {
          ...parts.usage,
          latencyMs: Date.now() - startedAt,
        },
        reasoningSummary: parts.reasoningText || 'Reasoning completed internally by Savant.',
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      ok: false,
      code: 'API_ERROR',
      error: isTimeout
        ? 'SubQ Savant request timed out before completing analysis.'
        : 'Network transport error reaching SubQ Savant API.',
    };
  }
}

export async function askSavantFollowUp(
  previousResponseId: string,
  question: string,
): Promise<DomainResult<FollowUpAnswer>> {
  const config = getSubqConfig();
  if (!config) {
    return {
      ok: false,
      code: 'API_ERROR',
      error: 'SUBQ_API_KEY is not configured on the server.',
    };
  }

  const cleanRespId = previousResponseId.trim();
  const cleanQuestion = question.trim();

  if (cleanRespId.length === 0 || cleanQuestion.length === 0) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'previousResponseId and question are required.',
    };
  }

  if (cleanRespId.length > 256 || cleanQuestion.length > 8000) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Follow-up inputs exceed allowed length limits.',
    };
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(`${config.baseUrl}/responses`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'subq-savant-1.4',
        previous_response_id: cleanRespId,
        input: cleanQuestion,
        reasoning: { effort: 'low' },
        max_output_tokens: 4000,
        store: true,
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!res.ok) {
      await res.body?.cancel();
      return {
        ok: false,
        code: 'API_ERROR',
        error: sanitizeSubqHttpError('SubQ follow-up', res.status),
      };
    }

    const payload: unknown = await res.json();
    const parts = extractSubqResponseParts(payload);
    if (!parts || parts.outputText.trim().length === 0) {
      return {
        ok: false,
        code: 'PARSE_ERROR',
        error: 'Empty or invalid follow-up payload from SubQ /v1/responses.',
      };
    }

    return {
      ok: true,
      data: {
        mode: 'live-subq',
        responseId: parts.id,
        previousResponseId: cleanRespId,
        answer: parts.outputText,
        usage: {
          ...parts.usage,
          latencyMs: Date.now() - startedAt,
        },
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      ok: false,
      code: 'API_ERROR',
      error: isTimeout
        ? 'SubQ follow-up request timed out.'
        : 'Network transport error reaching SubQ follow-up API.',
    };
  }
}
