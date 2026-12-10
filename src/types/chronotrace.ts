export interface RepoFile {
  path: string;
  content: string;
  language: string;
  sizeBytes: number;
}

export interface CommitEntry {
  sha: string;
  author: string;
  dateIso: string;
  message: string;
  filesChanged: string[];
  diff: string;
  /** Used in curated presets and planted-case tests for exact recall measurement. */
  isCulprit?: boolean;
}

export interface IncidentInput {
  id: string;
  repoName: string;
  branch: string;
  title: string;
  summary: string;
  stackTrace: string;
  files: RepoFile[];
  commits: CommitEntry[];
  knownCulpritShas?: string[];
}

export interface PackedContext {
  repoName: string;
  systemInstructions: string;
  contextBody: string;
  stackTrace: string;
  estimatedTokens: number;
  maxTokens: number;
  includedFilesCount: number;
  totalFilesCount: number;
  includedCommitsCount: number;
  totalCommitsCount: number;
  includedCommitShas: string[];
  truncatedCommits: number;
}

export interface RagChunkMatch {
  id: string;
  sourceType: 'file' | 'commit';
  sourceRef: string;
  commitSha?: string;
  snippet: string;
  score: number;
  isCulprit: boolean;
}

export interface RagBaselineResult {
  topK: number;
  totalChunks: number;
  matches: RagChunkMatch[];
  foundCulpritShas: string[];
  missedCulpritShas: string[];
  recall: number;
  explanation: string;
}

export interface CausalNode {
  step: number;
  sha: string;
  dateIso: string;
  author: string;
  title: string;
  file: string;
  roleInChain: 'origin' | 'amplifier' | 'trigger';
  mechanism: string;
  whyRagMissed: string;
  snapSuspicion: number;
}

export interface TracePatch {
  targetFile: string;
  unifiedDiff: string;
  regressionTest: string;
  explanation: string;
}

export interface SavantUsageMetrics {
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  latencyMs: number;
  estimatedCostUsd: number;
}

export interface SavantCausalAnalysis {
  incidentTitle: string;
  rootCauseSummary: string;
  confidence: number;
  invariantBroken: string;
  causalChain: CausalNode[];
  patch: TracePatch;
  ragFailureDiagnosis: string;
}

export interface SnapCommitScore {
  sha: string;
  suspicion: number;
  rationale: string;
}

export type ExecutionMode = 'live-subq' | 'cached-replay';

export interface TraceRunResult {
  mode: ExecutionMode;
  presetId: string;
  repoName: string;
  responseId: string;
  conversationId: string;
  packedStats: {
    estimatedTokens: number;
    maxTokens: number;
    includedFilesCount: number;
    includedCommitsCount: number;
    totalCommitsCount: number;
  };
  snapScores: SnapCommitScore[];
  analysis: SavantCausalAnalysis;
  ragBaseline: RagBaselineResult;
  usage: SavantUsageMetrics;
  reasoningSummary: string;
}

export interface FollowUpAnswer {
  mode: ExecutionMode;
  responseId: string;
  previousResponseId: string;
  answer: string;
  usage: SavantUsageMetrics;
}

export type DomainResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: 'INVALID_INPUT' | 'BUDGET_EXCEEDED' | 'API_ERROR' | 'PARSE_ERROR' };
