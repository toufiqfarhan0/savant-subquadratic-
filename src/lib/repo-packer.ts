import { allocateBudgetItem, createBudgetState, sealBudget } from '@/lib/budget-state';
import type { DomainResult, IncidentInput, PackedContext } from '@/types/chronotrace';

export const SAVANT_MAX_CONTEXT = 4_000_000;
export const DEFAULT_PACK_BUDGET = 3_500_000;

export function estimateTokens(text: string): number {
  if (text.length === 0) return 0;
  return Math.ceil(text.length / 4);
}

const SYSTEM_INSTRUCTIONS = [
  'You are ChronoTrace, an elite repository-scale causal incident analyzer running on SubQ Savant.',
  'You are given the FULL repository source files, historical git commit diffs, and a failing stack trace in one single-request context.',
  'Find the exact multi-commit causal chain (2 to 5 commits across files/time) whose combined interaction broke an invariant.',
  'Cite exact commit SHAs, file paths, mechanisms, and explain specifically why chunked Top-K vector RAG over current files or stack-trace keywords fails to retrieve the historical commits.',
  'Return strictly valid JSON matching the requested schema.',
].join('\n');

export function packContext(
  input: IncidentInput,
  maxTokens: number = DEFAULT_PACK_BUDGET,
): DomainResult<PackedContext> {
  if (!Number.isFinite(maxTokens) || maxTokens <= 0 || maxTokens > SAVANT_MAX_CONTEXT) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: `maxTokens must be finite and within (0, ${SAVANT_MAX_CONTEXT}], received ${String(maxTokens)}`,
    };
  }

  if (input.stackTrace.trim().length === 0) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'stackTrace must be a non-empty string',
    };
  }

  const headerBlock = [
    `# INCIDENT: ${input.title}`,
    `Repository: ${input.repoName} (branch: ${input.branch})`,
    `Summary: ${input.summary}`,
    '',
  ].join('\n');

  const tailBlock = [
    '',
    '## FAILING STACK TRACE / ERROR SIGNAL',
    input.stackTrace,
  ].join('\n');

  const fixedTokens =
    estimateTokens(SYSTEM_INSTRUCTIONS) +
    estimateTokens(headerBlock) +
    estimateTokens(tailBlock) +
    32;

  if (fixedTokens > maxTokens) {
    return {
      ok: false,
      code: 'BUDGET_EXCEEDED',
      error: `Fixed prompt + stackTrace (${fixedTokens} tokens) exceeds maxTokens (${maxTokens})`,
    };
  }

  let budget = allocateBudgetItem(createBudgetState(maxTokens), fixedTokens);
  const fileSections: string[] = ['## REPOSITORY SOURCE SNAPSHOT'];

  const sortedFiles = [...input.files].sort((a, b) => a.path.localeCompare(b.path));
  for (const file of sortedFiles) {
    const block = `\n### FILE: ${file.path} (${file.language})\n\`\`\`${file.language}\n${file.content}\n\`\`\``;
    const cost = Math.max(1, estimateTokens(block));
    if (budget.status === 'open' && budget.usedTokens + cost <= budget.maxTokens) {
      budget = allocateBudgetItem(budget, cost);
      fileSections.push(block);
    }
  }
  const includedFilesCount = Math.max(0, budget.acceptedItems - 1);

  const commitSections: string[] = ['\n## HISTORICAL GIT COMMIT DIFFS (CHRONOLOGICAL)'];
  const includedCommitShas: string[] = [];

  const chronologicalCommits = [...input.commits].sort((a, b) =>
    a.dateIso.localeCompare(b.dateIso),
  );

  for (const commit of chronologicalCommits) {
    const block = [
      `\n### COMMIT ${commit.sha} | ${commit.dateIso} | ${commit.author}`,
      `Message: ${commit.message}`,
      `Files: ${commit.filesChanged.join(', ')}`,
      '```diff',
      commit.diff,
      '```',
    ].join('\n');

    const cost = Math.max(1, estimateTokens(block));
    if (budget.status === 'open' && budget.usedTokens + cost <= budget.maxTokens) {
      budget = allocateBudgetItem(budget, cost);
      commitSections.push(block);
      includedCommitShas.push(commit.sha);
    }
  }
  budget = sealBudget(budget);
  const truncatedCommits = Math.max(0, input.commits.length - includedCommitShas.length);

  const contextBody = [headerBlock, ...fileSections, ...commitSections, tailBlock].join('\n');
  const totalEstimated = estimateTokens(SYSTEM_INSTRUCTIONS) + estimateTokens(contextBody);

  return {
    ok: true,
    data: {
      repoName: input.repoName,
      systemInstructions: SYSTEM_INSTRUCTIONS,
      contextBody,
      stackTrace: input.stackTrace,
      estimatedTokens: Math.min(totalEstimated, budget.maxTokens),
      maxTokens: budget.maxTokens,
      includedFilesCount,
      totalFilesCount: input.files.length,
      includedCommitsCount: includedCommitShas.length,
      totalCommitsCount: input.commits.length,
      includedCommitShas,
      truncatedCommits,
    },
  };
}
