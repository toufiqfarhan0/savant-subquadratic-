# ChronoTrace — Live Demo Runbook (Under 3 Minutes)

Prep before recording or judging:
1. Ensure `.env.local` has a live `SUBQ_API_KEY` from [console.subq.ai](https://console.subq.ai).
2. Run `npm install && npm run build && npm run start -- -p 3000`.
3. Keep a second terminal open to show `npm test`, `node verify/check.mjs`, `npx 100x verify status`, and `node verify/live-e2e.mjs`.

---

### 0:00 – 0:30 | The Multi-Commit Problem & Coral Landing Desk (`/`)
- Visual: Open `http://127.0.0.1:3000/` and let the Hero Desk animation complete (`Traced` debossed stamp).
- Say: *"Real production incidents rarely live in one file. A reaper flag is turned off in September, worker concurrency jumps in October, and an early return lands in December. Chunked RAG searches stack-trace keywords and misses the older commits completely. ChronoTrace packs the whole codebase and git history into one SubQ Savant 4M call."*
- Scroll cleanly through `#how-it-traces` (sticky dossier + correspondence stack) and `#deliverables` (switch `Pool leak`, `Cache bleed`, `Ledger race`), then open `/how-it-works` briefly to show the five-stage architecture and formal invariants.

### 0:30 – 1:35 | Live SubQ Snap 1.3 + Savant 4M Trace (`/workbench`)
- Action: Click **Open workbench**. Confirm the header pill reads **`Live SubQ API`**.
- Action: Select `acme/checkout-relay` (`29 commits`) and click **Run causal trace**.
- Show while/after live response completes:
  - Live telemetry strip: packed tokens (`3.1K`), Savant ingest tokens, reasoning tokens, latency, and exact `$` cost (`resp_01a2...`, zero cached fakes).
  - Interactive `CausalTimelineSvg`: click Step 1 (`9a41c02`), Step 2 (`b72e118`), and Step 3 (`f30d98a`) to read each commit's role (`origin -> amplifier -> trigger`) and `Missed by RAG`.
  - **Snap suspicion (`/v1/systemone`)**: highlight how SubQ Snap scored the three root commits (`92%–100%`) against 26 noise commits (`0%`).
  - **SubQ Savant vs. Chunked RAG recall**: point out `3/3 commits linked (Settled)` vs deterministic Top-5 BM25 RAG (`33%` causal recall, blind to `9a41c02` and `f30d98a`).

### 1:35 – 2:15 | Unified Diff, Chained Follow-Up (`previous_response_id`), & Export
- Action: Scroll to **Proposed patch and test**, copy/inspect the fix diff in `src/webhooks/dispatcher.ts` and the generated regression test.
- Action: Type `"Which exact lines leak pooled connections and what try/finally change fixes it?"` in the follow-up input and click **Ask**.
- Show: Savant answers immediately using `previous_response_id` without re-uploading the repo (`cachedTokens` telemetry visible). Click **Export report** to download the Markdown postmortem, and switch briefly to the **Public GitHub** tab to show live arbitrary `owner/repo` ingestion.

### 2:15 – 2:50 | Pipeline & Reproducible Verification (`/pipeline` + CLI)
- Action: Open `http://127.0.0.1:3000/pipeline` to show the live recorded trace row alongside all three benchmarks.
- Show terminal:
  - `npm test` (`22` passed across `4` Vitest suites)
  - `node verify/check.mjs` (`14` states exhaustive pass on `budget-state.mjs`)
  - `npx 100x verify mutate budget-state` (`43/55` planted mutations killed, `78.2%`)
  - `node verify/live-e2e.mjs` (full live SSR + API + negative guards + Savant/Snap + follow-up check)
- Close: *"One full-context call, verified invariants, zero RAG blind spots."*
