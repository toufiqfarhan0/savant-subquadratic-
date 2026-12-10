import type { IncidentInput, RagBaselineResult, RagChunkMatch } from '@/types/chronotrace';

interface RawChunk {
  id: string;
  sourceType: 'file' | 'commit';
  sourceRef: string;
  commitSha?: string;
  text: string;
  isCulprit: boolean;
  tokens: string[];
}

const CHUNK_CHAR_SIZE = 2048; // ~512 tokens per RAG chunk

function tokenize(text: string): string[] {
  // Split camelCase, snake_case, file paths, and punctuation cleanly
  const expanded = text.replace(/([a-z])([A-Z])/g, '$1 $2');
  return expanded
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 2);
}

function buildChunks(input: IncidentInput): RawChunk[] {
  const chunks: RawChunk[] = [];
  const culpritSet = new Set(input.knownCulpritShas ?? []);

  for (const file of input.files) {
    for (let offset = 0, part = 0; offset < Math.max(1, file.content.length); offset += CHUNK_CHAR_SIZE, part += 1) {
      const slice = file.content.slice(offset, offset + CHUNK_CHAR_SIZE);
      const text = `${file.path}\n${slice}`;
      chunks.push({
        id: `file:${file.path}#${part}`,
        sourceType: 'file',
        sourceRef: file.path,
        text,
        isCulprit: false,
        tokens: tokenize(text),
      });
    }
  }

  for (const commit of input.commits) {
    const fullCommitText = `${commit.sha} ${commit.message} ${commit.filesChanged.join(' ')}\n${commit.diff}`;
    const isCulprit = Boolean(commit.isCulprit) || culpritSet.has(commit.sha);
    for (let offset = 0, part = 0; offset < Math.max(1, fullCommitText.length); offset += CHUNK_CHAR_SIZE, part += 1) {
      const slice = fullCommitText.slice(offset, offset + CHUNK_CHAR_SIZE);
      chunks.push({
        id: `commit:${commit.sha}#${part}`,
        sourceType: 'commit',
        sourceRef: `${commit.sha} — ${commit.message}`,
        commitSha: commit.sha,
        text: slice,
        isCulprit,
        tokens: tokenize(slice),
      });
    }
  }

  return chunks;
}

export function runRagBaseline(input: IncidentInput, topK: number = 5): RagBaselineResult {
  const safeTopK = Math.max(1, Math.min(20, Math.floor(topK)));
  const chunks = buildChunks(input);
  const queryTokens = Array.from(new Set(tokenize(`${input.stackTrace}\n${input.title}\n${input.summary}`)));

  const docCount = Math.max(1, chunks.length);
  const avgDocLen =
    chunks.reduce((sum, c) => sum + c.tokens.length, 0) / docCount || 1;

  // Document frequencies for BM25 IDF
  const df = new Map<string, number>();
  for (const q of queryTokens) {
    let count = 0;
    for (const chunk of chunks) {
      if (chunk.tokens.includes(q)) count += 1;
    }
    df.set(q, count);
  }

  const k1 = 1.5;
  const b = 0.75;

  const scored: RagChunkMatch[] = chunks.map((chunk) => {
    const tfMap = new Map<string, number>();
    for (const tok of chunk.tokens) {
      tfMap.set(tok, (tfMap.get(tok) ?? 0) + 1);
    }

    let score = 0;
    for (const q of queryTokens) {
      const tf = tfMap.get(q) ?? 0;
      if (tf === 0) continue;
      const nq = df.get(q) ?? 0;
      const idf = Math.log(1 + (docCount - nq + 0.5) / (nq + 0.5));
      const denom = tf + k1 * (1 - b + b * (chunk.tokens.length / avgDocLen));
      score += idf * ((tf * (k1 + 1)) / (denom || 1));
    }

    return {
      id: chunk.id,
      sourceType: chunk.sourceType,
      sourceRef: chunk.sourceRef,
      commitSha: chunk.commitSha,
      snippet: chunk.text.slice(0, 220).trim(),
      score: Number(score.toFixed(4)),
      isCulprit: chunk.isCulprit,
    };
  });

  scored.sort((a, bScore) => bScore.score - a.score);
  const matches = scored.slice(0, safeTopK);

  const expectedCulprits = new Set<string>(input.knownCulpritShas ?? []);
  for (const c of input.commits) {
    if (c.isCulprit) expectedCulprits.add(c.sha);
  }

  const retrievedCommitShas = new Set(
    matches.map((m) => m.commitSha).filter((sha): sha is string => typeof sha === 'string'),
  );

  const foundCulpritShas = Array.from(expectedCulprits).filter((sha) =>
    retrievedCommitShas.has(sha),
  );
  const missedCulpritShas = Array.from(expectedCulprits).filter(
    (sha) => !retrievedCommitShas.has(sha),
  );

  const recall =
    expectedCulprits.size === 0
      ? 1
      : Number((foundCulpritShas.length / expectedCulprits.size).toFixed(2));

  const explanation =
    expectedCulprits.size === 0
      ? `Chunked BM25 RAG scanned ${chunks.length} chunks (512-token windows) and returned top ${matches.length} lexical matches.`
      : `Chunked BM25 RAG (Top-${safeTopK} of ${chunks.length} chunks) retrieved ${foundCulpritShas.length}/${expectedCulprits.size} culprit commits (recall ${Math.round(recall * 100)}%). Historical commits lacking stack-trace keywords were invisible to top-K retrieval.`;

  return {
    topK: safeTopK,
    totalChunks: chunks.length,
    matches,
    foundCulpritShas,
    missedCulpritShas,
    recall,
    explanation,
  };
}
