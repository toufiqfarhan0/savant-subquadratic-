# ChronoTrace

ChronoTrace is a repository-scale causal incident debugger built on SubQ Savant (`subq-savant-1.4`) and SubQ Snap (`subq-snap-1.3`).

It packs an entire codebase, historical git commit diffs, and a failing stack trace into one Savant request. That lets it trace multi-commit regressions that chunked vector RAG misses.

## Why chunked RAG misses these bugs

Vector and BM25 RAG retrieve Top-K chunks matching words in a stack trace. Suppose an outage comes from three separate commits spread across three months:

1. A config flag is turned off in September.
2. A retry worker raises burst concurrency in October.
3. A webhook handler adds an early return before connection cleanup in December.

The older two commits share zero error keywords with the stack trace, so Top-K retrieval never surfaces them.

## How ChronoTrace uses SubQ Savant and Snap

- **SubQ Snap (`subq-snap-1.3` via `POST /v1/systemone`)**: Scores commit diffs in parallel against the failure signal (`noul` suspicion probabilities from `0.00` to `1.00`) to build a live Commit Suspicion Radar.
- **SubQ Savant (`subq-savant-1.4` via `POST /v1/responses`)**: Ingests the full repository snapshot, chronological commit diffs, failing trace, and Snap scores in a single 4M-context request. It returns strict JSON for the causal chain, unified fix patch, regression test, and RAG failure diagnosis.
- **Server-side context caching (`previous_response_id`)**: Follow-up questions continue directly from the stored Savant response ID (`previous_response_id`) and read cached tokens without re-uploading the codebase.
- **Local BM25 RAG comparator**: Runs deterministic 512-token chunked retrieval on the exact same repository and commits to show side-by-side recall against Savant.

## Architecture

```mermaid
flowchart LR
    U[Engineer or Judge] --> UI[ChronoTrace Instrument Panel]
    UI -->|Preset or Public GitHub Repo + Trace| API[POST /api/trace]
    API --> PACK[Repo + Git Diff Packer <= 3.5M Tokens]
    API --> RAG[Local 512-Token BM25 RAG Baseline]
    PACK -->|Commit Batches| SNAP[SubQ Snap 1.3 /v1/systemone]
    PACK -->|Full Repo + History + Snap Priors| SAVANT[SubQ Savant 1.4 /v1/responses]
    SAVANT -->|previous_response_id| FOLLOW[POST /api/followup Cached Q&A]
    SAVANT --> UI
    SNAP --> UI
    RAG --> UI
```

## Features

- Three curated multi-commit OSS incident presets (Connection Pool Leak, Cross-Tenant Edge Cache Bleed, Concurrent Refund/Ledger Race) with 27 to 29 commits each.
- Live public GitHub repository ingestion (`owner/repo` + stack trace or symptom).
- Interactive SVG causal timeline linking `ORIGIN -> AMPLIFIER -> TRIGGER` commits with per-node diff and RAG-blindness details.
- Copyable fix patch, generated regression test, and downloadable `.md` postmortem report.
- Explicit execution badges (`LIVE SUBQ API` vs `CACHED REPLAY`) with zero fabricated live token metrics.

## Quickstart

```bash
git clone <your-repo-url>
cd savant-subquadratic-
cp .env.example .env.local
# Add your SUBQ_API_KEY from https://console.subq.ai to .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

### Verification commands

```bash
npm run typecheck      # Strict TypeScript (noUncheckedIndexedAccess)
npm run lint           # ESLint
npm test               # Vitest unit + planted-regression RAG proof tests
node verify/check.mjs  # Exhaustive explicit-state model check for token budget invariants
npm run build          # Production Next.js build
```

## Honest limits

- Public GitHub ingestion caps fetches at 45 files and 25 commits by default to respect anonymous GitHub rate limits. Adding `GITHUB_TOKEN` in `.env.local` raises those limits.
- ChronoTrace never runs `npm install` or executes cloned repository code on the server.
- Pre-flight token counts use `Math.ceil(chars / 4)` estimation. Live runs display exact `input_tokens`, `cached_tokens`, and `reasoning_tokens` returned by SubQ `/v1/responses`.

## License

MIT. See [LICENSE](./LICENSE).
