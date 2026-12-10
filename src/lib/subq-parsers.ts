import type {
  CausalNode,
  CommitEntry,
  DomainResult,
  SavantCausalAnalysis,
  SavantUsageMetrics,
  SnapCommitScore,
  TracePatch,
} from '@/types/chronotrace';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function parseCausalNode(value: unknown): CausalNode | null {
  if (!isRecord(value)) return null;
  if (
    !isNumber(value.step) ||
    !isString(value.sha) ||
    !isString(value.dateIso) ||
    !isString(value.author) ||
    !isString(value.title) ||
    !isString(value.file) ||
    !isString(value.roleInChain) ||
    !isString(value.mechanism) ||
    !isString(value.whyRagMissed) ||
    !isNumber(value.snapSuspicion)
  ) {
    return null;
  }

  const role =
    value.roleInChain === 'origin' ||
    value.roleInChain === 'amplifier' ||
    value.roleInChain === 'trigger'
      ? value.roleInChain
      : 'amplifier';

  return {
    step: value.step,
    sha: value.sha,
    dateIso: value.dateIso,
    author: value.author,
    title: value.title,
    file: value.file,
    roleInChain: role,
    mechanism: value.mechanism,
    whyRagMissed: value.whyRagMissed,
    snapSuspicion: clampUnit(value.snapSuspicion),
  };
}

function parseTracePatch(value: unknown): TracePatch | null {
  if (!isRecord(value)) return null;
  if (
    !isString(value.targetFile) ||
    !isString(value.unifiedDiff) ||
    !isString(value.regressionTest) ||
    !isString(value.explanation)
  ) {
    return null;
  }
  return {
    targetFile: value.targetFile,
    unifiedDiff: value.unifiedDiff,
    regressionTest: value.regressionTest,
    explanation: value.explanation,
  };
}

export function parseSavantAnalysisJson(rawJson: string): DomainResult<SavantCausalAnalysis> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      code: 'PARSE_ERROR',
      error: `Invalid JSON from Savant: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, code: 'PARSE_ERROR', error: 'Savant JSON root is not an object' };
  }

  if (
    !isString(parsed.incidentTitle) ||
    !isString(parsed.rootCauseSummary) ||
    !isNumber(parsed.confidence) ||
    !isString(parsed.invariantBroken) ||
    !Array.isArray(parsed.causalChain) ||
    !isString(parsed.ragFailureDiagnosis)
  ) {
    return { ok: false, code: 'PARSE_ERROR', error: 'Missing required fields in Savant analysis' };
  }

  const causalChain: CausalNode[] = [];
  for (const item of parsed.causalChain) {
    const node = parseCausalNode(item);
    if (!node) {
      return { ok: false, code: 'PARSE_ERROR', error: 'Invalid causalChain node in Savant output' };
    }
    causalChain.push(node);
  }

  const patch = parseTracePatch(parsed.patch);
  if (!patch) {
    return { ok: false, code: 'PARSE_ERROR', error: 'Invalid patch object in Savant output' };
  }

  return {
    ok: true,
    data: {
      incidentTitle: parsed.incidentTitle,
      rootCauseSummary: parsed.rootCauseSummary,
      confidence: clampUnit(parsed.confidence),
      invariantBroken: parsed.invariantBroken,
      causalChain,
      patch,
      ragFailureDiagnosis: parsed.ragFailureDiagnosis,
    },
  };
}

export function extractSubqResponseParts(payload: unknown): {
  id: string;
  conversationId: string;
  outputText: string;
  reasoningText: string;
  usage: SavantUsageMetrics;
} | null {
  if (!isRecord(payload) || !isString(payload.id) || !Array.isArray(payload.output)) {
    return null;
  }
  if (payload.status === 'failed' || (isRecord(payload.error) && payload.error !== null)) {
    return null;
  }

  let outputText = '';
  let reasoningText = '';

  for (const block of payload.output) {
    if (!isRecord(block) || !Array.isArray(block.content)) continue;
    if (block.type === 'message') {
      for (const part of block.content) {
        if (isRecord(part) && part.type === 'output_text' && isString(part.text)) {
          outputText += part.text;
        }
      }
    } else if (block.type === 'reasoning') {
      for (const part of block.content) {
        if (isRecord(part) && part.type === 'reasoning_text' && isString(part.text)) {
          reasoningText += part.text;
        }
      }
    }
  }

  const conversationId =
    isRecord(payload.conversation) && isString(payload.conversation.id)
      ? payload.conversation.id
      : '';

  let inputTokens = 0;
  let cachedTokens = 0;
  let outputTokens = 0;
  let reasoningTokens = 0;
  let totalTokens = 0;

  if (isRecord(payload.usage)) {
    inputTokens = isNumber(payload.usage.input_tokens) ? payload.usage.input_tokens : 0;
    outputTokens = isNumber(payload.usage.output_tokens) ? payload.usage.output_tokens : 0;
    totalTokens = isNumber(payload.usage.total_tokens) ? payload.usage.total_tokens : inputTokens + outputTokens;

    if (isRecord(payload.usage.input_tokens_details) && isNumber(payload.usage.input_tokens_details.cached_tokens)) {
      cachedTokens = payload.usage.input_tokens_details.cached_tokens;
    }
    if (isRecord(payload.usage.output_tokens_details) && isNumber(payload.usage.output_tokens_details.reasoning_tokens)) {
      reasoningTokens = payload.usage.output_tokens_details.reasoning_tokens;
    }
  }

  const uncachedInput = Math.max(0, inputTokens - cachedTokens);
  const estimatedCostUsd = Number(
    ((uncachedInput / 1_000_000) * 0.1 +
      (cachedTokens / 1_000_000) * 0.01 +
      (outputTokens / 1_000_000) * 0.5).toFixed(6),
  );

  return {
    id: payload.id,
    conversationId,
    outputText,
    reasoningText,
    usage: {
      inputTokens,
      cachedTokens,
      outputTokens,
      reasoningTokens,
      totalTokens,
      latencyMs: 0,
      estimatedCostUsd,
    },
  };
}

export function extractSnapProbability(payload: unknown, questionKey: string): number {
  if (!isRecord(payload) || !isRecord(payload.answers)) return 0;
  const answer = payload.answers[questionKey];
  if (!isRecord(answer)) return 0;
  if (isNumber(answer.noul)) return clampUnit(answer.noul);
  return 0;
}

export function mergeSnapScores(
  commits: CommitEntry[],
  scores: SnapCommitScore[],
): SnapCommitScore[] {
  const bySha = new Map<string, SnapCommitScore>();
  for (const s of scores) {
    bySha.set(s.sha, {
      sha: s.sha,
      suspicion: clampUnit(s.suspicion),
      rationale: s.rationale,
    });
  }

  const merged: SnapCommitScore[] = commits.map((c) => {
    const existing = bySha.get(c.sha);
    if (existing) return existing;
    return {
      sha: c.sha,
      suspicion: 0,
      rationale: 'Not flagged during Snap pre-triage.',
    };
  });

  merged.sort((a, b) => b.suspicion - a.suspicion);
  return merged;
}
