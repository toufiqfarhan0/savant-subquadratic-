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

export function getSubqConfig(): { apiKey: string; baseUrl: string } | null {
  const apiKey = process.env.SUBQ_API_KEY?.trim() ?? '';
  if (apiKey.length === 0) return null;
  const baseUrl = (process.env.SUBQ_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/$/, '');
  return { apiKey, baseUrl };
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
): Promise<SnapCommitScore[]> {
  const config = getSubqConfig();
  if (!config) return mergeSnapScores(commits, []);

  // Score newest commits first up to maxToScore via SubQ Snap (/v1/systemone, 100 concurrent limit)
  const sortedNewestFirst = [...commits].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  const targets = sortedNewestFirst.slice(0, maxToScore);

  const scored = await Promise.all(
    targets.map(async (commit): Promise<SnapCommitScore> => {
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

        if (!res.ok) {
          return {
            sha: commit.sha,
            suspicion: 0,
            rationale: `Snap HTTP ${res.status}`,
          };
        }

        const data: unknown = await res.json();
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
      } catch {
        return {
          sha: commit.sha,
          suspicion: 0,
          rationale: 'Snap triage timed out',
        };
      }
    }),
  );

  return mergeSnapScores(commits, scored);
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

  const snapBrief = snapScores
    .slice(0, 12)
    .map((s) => `- ${s.sha}: snap_suspicion=${s.suspicion.toFixed(2)} (${s.rationale})`)
    .join('\n');

  const promptText = [
    packed.systemInstructions,
    '',
    packed.contextBody,
    '',
    '## SUBQ SNAP PRE-TRIAGE SIGNALS (384K DECISIONS API)',
    snapBrief || 'No Snap pre-triage scores.',
    '',
    'Analyze the ENTIRE repository + ALL historical commits together and return the strict JSON causal chain, fix patch, regression test, and RAG failure diagnosis.',
  ].join('\n');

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
        input: promptText,
        reasoning: { effort: reasoningEffort },
        max_output_tokens: 16_000,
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
      const errText = await res.text();
      return {
        ok: false,
        code: 'API_ERROR',
        error: `SubQ Savant returned HTTP ${res.status}: ${errText.slice(0, 300)}`,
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
    return {
      ok: false,
      code: 'API_ERROR',
      error: `SubQ Savant request failed: ${err instanceof Error ? err.message : String(err)}`,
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

  if (previousResponseId.trim().length === 0 || question.trim().length === 0) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'previousResponseId and question are required.',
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
        previous_response_id: previousResponseId,
        input: question,
        reasoning: { effort: 'low' },
        max_output_tokens: 4000,
        store: true,
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        code: 'API_ERROR',
        error: `SubQ follow-up HTTP ${res.status}: ${errText.slice(0, 300)}`,
      };
    }

    const payload: unknown = await res.json();
    const parts = extractSubqResponseParts(payload);
    if (!parts) {
      return {
        ok: false,
        code: 'PARSE_ERROR',
        error: 'Unexpected follow-up payload from SubQ /v1/responses.',
      };
    }

    return {
      ok: true,
      data: {
        mode: 'live-subq',
        responseId: parts.id,
        previousResponseId,
        answer: parts.outputText,
        usage: {
          ...parts.usage,
          latencyMs: Date.now() - startedAt,
        },
      },
    };
  } catch (err) {
    return {
      ok: false,
      code: 'API_ERROR',
      error: `Follow-up request failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
