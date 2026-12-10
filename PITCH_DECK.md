# ChronoTrace — Contextmaxxing Pitch Deck

> **Competition:** Subquadratic Contextmaxxing Competition (`#BuiltWithSavant`)  
> **Tracks:** Best Coding Application · Grand Prize  
> **Stack:** `subq-savant-1.4` (`/v1/responses`) + `subq-snap-1.3` (`/v1/systemone`) + Next.js 15 + TypeScript

---

## Slide 1 · The Incident Nobody Can Grep
**"Line 48 of `pool.ts` threw `ConnectionAcquireTimeout`. Why did a ten-week-old config change break checkout webhooks today?"**

- Single-file stack traces show where execution failed, never the multi-commit causal graph that armed the failure.
- Three unrelated PRs across `config/runtime-flags.ts`, `src/queue/retry-worker.ts`, and `src/webhooks/dispatcher.ts` interact silently under burst duplicate retries.

---

## Slide 2 · Why Short-Context Retrieval (RAG / BM25) Fails
**Lexical and vector Top-K retrieval searches symptoms, not causality.**

| Failure Case | Packed Bundle | Top-5 BM25 Recall | Why Chunked RAG Misses It |
| --- | --- | ---: | --- |
| `acme/checkout-relay` (`29` commits) | `3,123` tok | **`33%`** | Flag & fanout diffs contain zero pool-timeout keywords |
| `nova/edge-gateway` (`27` commits) | `2,614` tok | **`67%`** | Vary-header & edge-rule splits live across distant commits |
| `pulse/credits-engine` (`27` commits) | `2,597` tok | **`33%`** | Overdraft flag & mutex decoupling predate refund trigger |

---

## Slide 3 · The ChronoTrace Architecture
**Pack whole repositories and chronological commit diffs into one 4M-token pass.**

1. **Formal Token Budget Packer (`src/lib/repo-packer.ts`, `budget-state.mjs`):** Deterministic integer bounds `(0, 3_500_000]` inside Savant's `4M` window.
2. **Parallel Commit Radar (`subq-snap-1.3` `/v1/systemone`):** Pre-scores up to `35` commits concurrently with `noul` suspicion probabilities.
3. **Full-Context Causal Synthesis (`subq-savant-1.4` `/v1/responses`):** Reads full files, chronological diffs, trace, and Snap scores to emit strict JSON (`CAUSAL_ANALYSIS_SCHEMA`).
4. **Stateful Follow-Up Debugging (`previous_response_id`):** Continues Q&A on stored Savant context at `$0.01/M` cached input tokens.

---

## Slide 4 · Live Workbench Experience (`/workbench`)
**Built for real incident responders, zero mocked outputs.**

- Strict `liveOnly: true` runtime (`400` on `demoOnly`/`replay_*`, `503` without `SUBQ_API_KEY`).
- Interactive SVG timeline (`ORIGIN -> AMPLIFIER -> TRIGGER`) with per-commit RAG-blindness diagnosis.
- Unified fix diff, regression test, Markdown report export, and arbitrary public GitHub `owner/repo` ingestion.

---

## Slide 5 · Aligning to All Four Judging Criteria

- **Use of long context:** Multi-commit bugs deliberately break keyword retrieval (`33%`–`67%` BM25 recall) and require whole-repo + whole-history reasoning in one request.
- **Technical execution:** Strict TypeScript, `CAUSAL_ANALYSIS_SCHEMA` validation, fail-closed SSRF/input bounds, zero console/HTTP errors in Chrome E2E across `1440×900` and `390×844`.
- **Usefulness:** Works on curated benchmarks and live GitHub repos; delivers an actionable patch and regression test in under 30s (`19.6s` measured on `credits-engine`).
- **Originality:** Dual SubQ model workflow (`subq-snap-1.3` commit radar feeding `subq-savant-1.4` 4M graph synthesis) verified side by side against local BM25 chunking.

---

## Slide 6 · Reproducible Engineering Rigor
- **Vitest + React Testing Library:** `4` suites, `22/22` tests passing.
- **Formal Model Checker (`verify/check.mjs`):** Exhaustive `14`-state BFS verifying 3 safety invariants + liveness property (`43/55` planted mutations killed, `78.2%`).
- **Security & Lint (`ECC` + `100x`):** AgentShield `100/100 (Grade A)`, Hallmark `sloplint` `0 FAIL`, responsive sweep `0 broken` across 6 viewports.

---

## Slide 7 · Public Links & Verification
- **Routes:** `/` (Desk Showcase) · `/how-it-works` (Full Technical Guide) · `/workbench` (Live Trace Engine) · `/pipeline` (Stage Flow & Benchmarks)
- **Run live smoke test:** `node verify/live-e2e.mjs` (runs live SubQ Snap + Savant + chained `previous_response_id` follow-up)
