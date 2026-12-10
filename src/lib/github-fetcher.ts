import type { CommitEntry, DomainResult, IncidentInput, RepoFile } from '@/types/chronotrace';

const GITHUB_SLUG_RE =
  /^(?:https?:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?(?:\/.*)?$/;
const GITHUB_OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const GITHUB_REPO_RE = /^[A-Za-z0-9_.-]{1,100}$/;

const SKIP_PATH_RE =
  /(?:^|\/)(?:node_modules|\.git|dist|build|\.next|coverage|vendor|__pycache__|package-lock\.json|yarn\.lock|pnpm-lock\.yaml)|(?:\.(?:png|jpg|jpeg|gif|webp|ico|svg|woff2?|ttf|eot|pdf|zip|gz|tar|mp4|webm|lock|map))$/i;

const MAX_FILE_BYTES = 150_000;
const COMMIT_FETCH_CONCURRENCY = 6;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseGitHubRepoSlug(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim();
  const match = GITHUB_SLUG_RE.exec(trimmed);
  if (!match) return null;
  const owner = match[1];
  const repo = match[2];
  if (!owner || !repo) return null;
  if (owner === '.' || owner === '..' || repo === '.' || repo === '..') return null;
  if (!GITHUB_OWNER_RE.test(owner) || !GITHUB_REPO_RE.test(repo)) return null;
  return { owner, repo };
}

function isSafeRepoPath(filePath: string): boolean {
  if (!filePath || filePath.startsWith('/')) return false;
  const segments = filePath.split('/');
  return !segments.some((seg) => seg === '.' || seg === '..' || seg.length === 0);
}

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ChronoTrace-Contextmaxxing',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function detectLanguage(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? 'text';
  const map: Record<string, string> = {
    ts: 'ts',
    tsx: 'tsx',
    js: 'js',
    jsx: 'jsx',
    py: 'python',
    go: 'go',
    rs: 'rust',
    md: 'markdown',
    json: 'json',
    yml: 'yaml',
    yaml: 'yaml',
  };
  return map[ext] ?? ext;
}

export async function fetchPublicGitHubIncident(
  repoInput: string,
  stackTrace: string,
  commitLimit: number = 25,
  fileLimit: number = 45,
): Promise<DomainResult<IncidentInput>> {
  const parsed = parseGitHubRepoSlug(repoInput);
  if (!parsed) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Enter a valid public GitHub repo (e.g. "vercel/swr" or "https://github.com/owner/repo").',
    };
  }

  if (stackTrace.trim().length < 8) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Provide a stack trace, error log, or failing symptom (at least 8 characters).',
    };
  }

  const owner = encodeURIComponent(parsed.owner);
  const repo = encodeURIComponent(parsed.repo);
  const safeRepoName = `${parsed.owner}/${parsed.repo}`;
  const clampedFiles = Math.min(80, Math.max(1, Math.floor(fileLimit)));
  const clampedCommits = Math.min(40, Math.max(5, Math.floor(commitLimit)));
  const headers = githubHeaders();

  try {
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      signal: AbortSignal.timeout(15_000),
    });

    if (!repoRes.ok) {
      return {
        ok: false,
        code: 'API_ERROR',
        error: `GitHub repo lookup failed (HTTP ${repoRes.status}) for ${safeRepoName}.`,
      };
    }

    const repoMeta: unknown = await repoRes.json();
    const defaultBranch =
      isRecord(repoMeta) && typeof repoMeta.default_branch === 'string'
        ? repoMeta.default_branch
        : 'main';

    const [treeRes, commitsRes] = await Promise.all([
      fetch(
        `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
        { headers, signal: AbortSignal.timeout(15_000) },
      ),
      fetch(
        `https://api.github.com/repos/${owner}/${repo}/commits?per_page=${clampedCommits}`,
        { headers, signal: AbortSignal.timeout(15_000) },
      ),
    ]);

    const files: RepoFile[] = [];
    if (!treeRes.ok) {
      return {
        ok: false,
        code: 'API_ERROR',
        error: `GitHub tree lookup failed (HTTP ${treeRes.status}) for ${safeRepoName}.`,
      };
    }

    const treeJson: unknown = await treeRes.json();
    const rawTree = isRecord(treeJson) && Array.isArray(treeJson.tree) ? treeJson.tree : [];

    const allBlobs: string[] = [];
    for (const item of rawTree) {
      if (!isRecord(item)) continue;
      if (item.type !== 'blob' || typeof item.path !== 'string') continue;
      if (!isSafeRepoPath(item.path) || SKIP_PATH_RE.test(item.path)) continue;
      const size = typeof item.size === 'number' ? item.size : 0;
      if (size > MAX_FILE_BYTES) continue;
      allBlobs.push(item.path);
    }

    // Prioritize code files over docs/config so Savant sees core source first
    const isCodePath = (p: string) => /\.(?:ts|tsx|js|jsx|mjs|py|go|rs|java|rb|cs)$/i.test(p);
    allBlobs.sort((a, b) => Number(isCodePath(b)) - Number(isCodePath(a)) || a.localeCompare(b));
    const candidatePaths = allBlobs.slice(0, clampedFiles);

    const fetchedFiles = await Promise.all(
      candidatePaths.map(async (filePath): Promise<RepoFile | null> => {
        try {
          const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
          const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(defaultBranch)}/${encodedPath}`;
          const rawRes = await fetch(rawUrl, { signal: AbortSignal.timeout(10_000) });
          if (!rawRes.ok) return null;
          const declaredLen = Number(rawRes.headers.get('content-length') ?? '0');
          if (declaredLen > MAX_FILE_BYTES) return null;
          const content = await rawRes.text();
          const sizeBytes = Buffer.byteLength(content, 'utf8');
          if (sizeBytes > MAX_FILE_BYTES) return null;
          return {
            path: filePath,
            content,
            language: detectLanguage(filePath),
            sizeBytes,
          };
        } catch {
          return null;
        }
      }),
    );

    for (const f of fetchedFiles) {
      if (f) files.push(f);
    }

    if (!commitsRes.ok) {
      return {
        ok: false,
        code: 'API_ERROR',
        error: `GitHub commit history lookup failed (HTTP ${commitsRes.status}) for ${safeRepoName}.`,
      };
    }

    const commits: CommitEntry[] = [];
    const commitsJson: unknown = await commitsRes.json();
    const list = Array.isArray(commitsJson) ? commitsJson.slice(0, clampedCommits) : [];

    let rateLimitedStatus: number | null = null;

    for (let i = 0; i < list.length; i += COMMIT_FETCH_CONCURRENCY) {
      const batch = list.slice(i, i + COMMIT_FETCH_CONCURRENCY);
      const detailed = await Promise.all(
        batch.map(async (item): Promise<CommitEntry | null> => {
          if (!isRecord(item) || typeof item.sha !== 'string') return null;
          const fullSha = item.sha;
          if (!/^[a-fA-F0-9]{7,40}$/.test(fullSha)) return null;
          const sha = fullSha.slice(0, 7);
          const commitObj = isRecord(item.commit) ? item.commit : null;
          const message =
            commitObj && typeof commitObj.message === 'string'
              ? commitObj.message.split('\n')[0] ?? ''
              : '';
          const authorObj = commitObj && isRecord(commitObj.author) ? commitObj.author : null;
          const author = authorObj && typeof authorObj.name === 'string' ? authorObj.name : 'unknown';
          const dateIso =
            authorObj && typeof authorObj.date === 'string'
              ? authorObj.date
              : new Date().toISOString();

          try {
            const detailRes = await fetch(
              `https://api.github.com/repos/${owner}/${repo}/commits/${encodeURIComponent(fullSha)}`,
              { headers, signal: AbortSignal.timeout(10_000) },
            );
            if (detailRes.status === 403 || detailRes.status === 429) {
              rateLimitedStatus = detailRes.status;
              return null;
            }
            if (!detailRes.ok) {
              return { sha, author, dateIso, message, filesChanged: [], diff: '' };
            }
            const detailJson: unknown = await detailRes.json();
            const changedFiles =
              isRecord(detailJson) && Array.isArray(detailJson.files) ? detailJson.files : [];
            const filesChanged: string[] = [];
            const diffParts: string[] = [];
            for (const f of changedFiles.slice(0, 12)) {
              if (!isRecord(f) || typeof f.filename !== 'string') continue;
              filesChanged.push(f.filename);
              if (typeof f.patch === 'string') {
                diffParts.push(`--- ${f.filename}\n${f.patch.slice(0, 3000)}`);
              }
            }
            return {
              sha,
              author,
              dateIso,
              message,
              filesChanged,
              diff: diffParts.join('\n'),
            };
          } catch {
            return { sha, author, dateIso, message, filesChanged: [], diff: '' };
          }
        }),
      );

      if (rateLimitedStatus !== null) {
        return {
          ok: false,
          code: 'API_ERROR',
          error: `GitHub API rate limit (HTTP ${rateLimitedStatus}) reached while loading commit diffs for ${safeRepoName}.`,
        };
      }

      for (const c of detailed) {
        if (c) commits.push(c);
      }
    }

    if (files.length === 0 && commits.length === 0) {
      return {
        ok: false,
        code: 'API_ERROR',
        error: `No readable source files or commits found in ${safeRepoName}.`,
      };
    }

    return {
      ok: true,
      data: {
        id: `github:${safeRepoName}`,
        repoName: safeRepoName,
        branch: defaultBranch,
        title: `Live GitHub Investigation: ${safeRepoName}`,
        summary: `Ingested ${files.length} source files and ${commits.length} historical commits from ${safeRepoName}.`,
        stackTrace: stackTrace.trim(),
        files,
        commits,
      },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      ok: false,
      code: 'API_ERROR',
      error: isTimeout
        ? 'GitHub repository fetch timed out.'
        : 'Network error fetching public GitHub repository.',
    };
  }
}
