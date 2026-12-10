# ChronoTrace (PRODUCT.md)

ChronoTrace is a repository-scale causal incident forensics application powered by SubQ Snap 1.3 and SubQ Savant 1.4 (4M-token context window).

## Core Capabilities
1. **Repository-Scale Context Packing (`src/lib/repo-packer.ts`, `src/lib/budget-state.mjs`):** Packs source files, historical git commit diffs, and failing stack traces into a single 3.5M-token budget with formal overflow protection.
2. **Two-Stage SubQ Pipeline (`src/lib/subq-client.ts`, `src/app/api/trace/route.ts`):** Pre-scores up to 35 commit diffs via SubQ Snap (`/v1/systemone`) and synthesizes the multi-commit origin-amplifier-trigger chain via SubQ Savant (`/v1/responses`), supporting both curated benchmarks and live public GitHub ingestion with strict live-only enforcement.
3. **Chunked RAG Baseline Comparison (`src/lib/rag-baseline.ts`):** Indexes the exact same repository into 512-token shards with Top-K BM25 scoring to expose multi-commit blind spots empirically.
4. **Unified Fix & Stateful Follow-Up (`src/app/api/followup/route.ts`):** Renders unified diffs, regression tests, Markdown export, and stateful Q&A chained via `previous_response_id`.
