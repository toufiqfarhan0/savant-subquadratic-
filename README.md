# ChronoTrace

<p align="center">
  <a href="#judge-the-gate-in-90-seconds"><img src="assets/chronotrace-landing-hero.png" alt="ChronoTrace felt desk hero with glassine crash envelope, cotton forensics dossier, tucked causal patch slip, and coral debossed Traced stamp" width="100%"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Contextmaxxing-Best%20Coding%20App%20(%245K)%20%2B%20Grand%20Prize%20(%2420K)-F06A3D?style=for-the-badge&labelColor=231F1D" alt="The Contextmaxxing Competition Track: Best Coding Application and Grand Prize">
  <img src="https://img.shields.io/badge/SubQ%20Savant%201.4-4M%20Context%20Window-C85B3C?style=for-the-badge&labelColor=231F1D" alt="SubQ Savant 1.4 4M Context Window">
  <img src="https://img.shields.io/badge/SubQ%20Snap%201.3-Commit%20Pre--Triage-231F1D?style=for-the-badge&labelColor=57534E" alt="SubQ Snap 1.3 Commit Pre-Triage">
  <img src="https://img.shields.io/badge/Execution-Strict%20Live%20SubQ%20API-2E7D32?style=for-the-badge&labelColor=231F1D" alt="Strict Live SubQ API Only">
  <a href="#judge-the-gate-in-90-seconds"><img src="https://img.shields.io/badge/100x%20verify-14%20states%20exhaustive-1D4ED8?style=for-the-badge&labelColor=231F1D" alt="14 states exhaustive check holds"></a>
  <a href="#deploy-to-vercel-free-hobby-plan"><img src="https://img.shields.io/badge/Vercel-Hobby%20300s%20Ready-000000?style=for-the-badge&logo=vercel&logoColor=white&labelColor=231F1D" alt="Vercel Free Hobby Deploy Ready"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FAF8F5?style=for-the-badge&labelColor=231F1D" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#why-chunked-rag-misses-these-bugs">Why Savant 4M</a>
  &nbsp;·&nbsp; <a href="#live-screens-and-forensic-workflow">Live screens</a>
  &nbsp;·&nbsp; <a href="#by-the-numbers">By the numbers</a>
  &nbsp;·&nbsp; <a href="#judge-the-gate-in-90-seconds">Judge in 90s</a>
  &nbsp;·&nbsp; <a href="#primary-track-and-category-fit">Track fit</a>
  &nbsp;·&nbsp; <a href="#how-it-works">How it works</a>
  &nbsp;·&nbsp; <a href="#quick-start">Run it</a>
  &nbsp;·&nbsp; <a href="#deploy-to-vercel-free-hobby-plan">Deploy Vercel</a>
  &nbsp;·&nbsp; <a href="#http-api-and-routes">API &amp; routes</a>
  &nbsp;·&nbsp; <a href="./DEMO_SCRIPT.md">Demo script</a>
  &nbsp;·&nbsp; <a href="./PITCH_DECK.md">Pitch deck</a>
  &nbsp;·&nbsp; <a href="#repository-layout">Repo map</a>
</p>

<br>

> **"The stack trace points at line 48 of `pool.ts`. Why did a database pool leak only start firing ten weeks later?"**<br>
> On production incidents, outages rarely start inside the single line that throws. A background cleanup flag gets turned off in September. A retry queue raises burst fanout in October. An idempotent early return lands in December, starving connection pools under concurrent duplicate traffic.

Vector and BM25 RAG retrieve Top-K chunks sharing keywords with the failing stack trace. Because those earlier config and fanout commits mention zero crash symbols (`ConnectionAcquireTimeout`, `NegativeBalanceError`, `billing_tier`), Top-K retrieval drops them completely.

ChronoTrace packs the full codebase, complete chronological commit diffs, and the stack trace into one 4M-token SubQ Savant request (`subq-savant-1.4` pre-scored by `subq-snap-1.3`). Each trace returns a verified `origin -> amplifier -> trigger` commit chain, a minimal unified patch, a regression test, and stateful follow-up debugging over `previous_response_id`. Built for The Contextmaxxing Competition with strict live SubQ API execution and zero cached fakes.

Local Workbench: [`/workbench`](http://127.0.0.1:3000/workbench) · How It Works: [`/how-it-works`](http://127.0.0.1:3000/how-it-works) · Pipeline & Benchmarks: [`/pipeline`](http://127.0.0.1:3000/pipeline) · Creative Mode Pitch Deck: [`/pitch`](http://127.0.0.1:3000/pitch) · Demo Runbook: [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md) · Pitch Deck Notes: [`PITCH_DECK.md`](PITCH_DECK.md) · API Health: [`/api/health`](http://127.0.0.1:3000/api/health). Clone this repository and follow [Quick start](#quick-start) to run live traces with your key from [console.subq.ai](https://console.subq.ai).

## Table of contents

- [What it is](#what-it-is)
- [Primary track and category fit](#primary-track-and-category-fit)
- [Why chunked RAG misses these bugs](#why-chunked-rag-misses-these-bugs)
- [Live screens and forensic workflow](#live-screens-and-forensic-workflow)
- [How anyone can use it](#how-anyone-can-use-it)
- [What it does](#what-it-does)
- [How ChronoTrace uses SubQ Savant and Snap](#how-chronotrace-uses-subq-savant-and-snap)
- [Built with](#built-with)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Verification and live-only guarantees](#verification-and-live-only-guarantees)
  - [By the numbers](#by-the-numbers)
  - [Judge the gate in 90 seconds](#judge-the-gate-in-90-seconds)
  - [The failures verification catches](#the-failures-verification-catches)
  - [How this meets the Contextmaxxing criteria](#how-this-meets-the-contextmaxxing-criteria)
  - [Honesty: limitations](#honesty-limitations)
- [How it works](#how-it-works)
  - [One live trace turn, measured](#one-live-trace-turn-measured)
  - [Source & invariant map](#source--invariant-map)
- [HTTP API and routes](#http-api-and-routes)
- [Curated benchmark repositories](#curated-benchmark-repositories)
- [Configuration](#configuration)
- [Deploy to Vercel (Free Hobby Plan)](#deploy-to-vercel-free-hobby-plan)
- [Repository layout](#repository-layout)

## What it is

ChronoTrace treats postmortem debugging as a single-call long-context graph problem instead of a keyword search problem:

- **Commits packed whole, not shredded:** [`packContext`](src/lib/repo-packer.ts#L20-L128) packs sorted source files and chronological commit diffs through [`budget-state.mjs`](src/lib/budget-state.mjs#L1-L42). It guarantees packed bundles stay within a `3.5M`-token cap inside Savant's `4,000,000`-token window.
- **Two SubQ models working together:** [`scoreCommitsWithSnap`](src/lib/subq-client.ts#L126-L240) pre-scores up to `35` commits in parallel via `subq-snap-1.3` (`POST /v1/systemone`). [`analyzeWithSavant`](src/lib/subq-client.ts#L242-L349) then synthesizes the codebase, diffs, stack trace, and Snap scores in one JSON Schema call to `subq-savant-1.4` (`POST /v1/responses`).
- **Empirical RAG comparator:** [`runRagBaseline`](src/lib/rag-baseline.ts#L63-L150) shards the exact same bundle into deterministic `2048`-character (`~512`-token) Okapi BM25 chunks (`topK = 5`). Every run compares Savant directly against chunked retrieval recall (`33%` to `67%`).
- **Strict `live-subq` enforcement:** `demoOnly: true` payloads (`400`), `replay_*` IDs (`400`), and missing `SUBQ_API_KEY` configs (`503`) fail explicitly rather than falling back to canned responses.

## Primary track and category fit

Per Section 7 of The Contextmaxxing Competition Official Rules, category prizes are judged within each category and **each entry is considered for every category it fits**:

| Track | Prize | Fit in ChronoTrace |
| --- | --- | --- |
| **Best Coding Application** *(Primary Track)* | `$5,000` (`$2,500` cash + `$2,500` credits) | Pushes repository-scale coding: packs whole codebases + chronological git commit histories (`budget-state.mjs` `3.5M` cap inside Savant's `4M` window) to synthesize `Origin -> Amplifier -> Trigger` root causes, unified diffs, and regression tests. |
| **Grand Prize** *(Overall)* | `$20,000` (`$10,000` cash + `$10,000` credits) | End-to-end live-only product with empirical Top-5 BM25 RAG recall proof (`33%`–`67%`), exhaustive 14-state formal verification, `78.2%` mutation kill suite, `100/100` AgentShield security audit, and 5 SSR routes. |
| **Best Agent Workflow** *(Secondary)* | `$5,000` (`$2,500` cash + `$2,500` credits) | Dual-model orchestration: bounded parallel `subq-snap-1.3` commit pre-triage (`/v1/systemone`) feeding single-shot `subq-savant-1.4` structured synthesis (`/v1/responses`) plus stateful `previous_response_id` follow-up chaining. |
| **Most Viral** *(Launch Post)* | `$5,000` (`$2,500` cash + `$2,500` credits) | Judged on launch post clarity, live demo video/screenshots on X (`@subquadratic`, `#BuiltWithSavant`, `#contest`), and engagement through Dec 18, 2026. |

## Why chunked RAG misses these bugs

Suppose a connection pool outage stems from three small commits spread across 10 weeks:

1. **Origin (`9a41c02`):** A cleanup reaper flag `strictCleanupGuard` is turned off in `config/runtime-flags.ts` during a Postgres migration.
2. **Amplifier (`b72e118`):** A worker burst constant `MAX_BURST_FANOUT` is raised from `4` to `24` in `src/queue/retry-worker.ts`.
3. **Trigger (`f30d98a`):** An early `if (hasProcessedEvent(eventId)) return` skips `finally { pool.release(lease); }` in `src/webhooks/dispatcher.ts`.

The older two commits mention zero crash symbols from `TimeoutError: ConnectionAcquireTimeout`. Vector/BM25 Top-5 chunk retrieval retrieves the failing call site and recent file state (`33%` recall), missing both `9a41c02` and `f30d98a` across control flow and time. SubQ Savant sees the entire codebase and chronological commit sequence together in one pass and links all three commits into an actionable patch.

## Live screens and forensic workflow

<table>
<tr>
<td width="50%"><img src="assets/chronotrace-workbench-trace.png" alt="ChronoTrace /workbench showing live SubQ telemetry (3.1K packed, 4.3K ingest, 143.28s, $0.0036), SVG causal commit chain 9a41c02 -> b72e118 -> f30d98a, and broken invariant notice" width="100%"></td>
<td width="50%"><img src="assets/chronotrace-savant-vs-rag.png" alt="SubQ Savant 4M (3/3 commits linked, Settled) side by side with Chunked BM25 RAG Top-5 retrieval showing 33% causal recall and missed culprit SHAs" width="100%"></td>
</tr>
<tr>
<td align="center"><sub><code>/workbench</code> — Live causal SVG chain &amp; SubQ telemetry (<code>resp_01a25...</code>)</sub></td>
<td align="center"><sub>Savant 4M (<code>3/3</code> linked) vs. Chunked BM25 RAG (<code>33%</code> recall)</sub></td>
</tr>
<tr>
<td width="50%"><img src="assets/chronotrace-patch-followup.png" alt="Unified fix patch for src/webhooks/dispatcher.ts, generated regression test, and live chained follow-up answer via previous_response_id" width="100%"></td>
<td width="50%"><img src="assets/chronotrace-pipeline.png" alt="ChronoTrace /pipeline showing three-stage forensic flow and Live runs vs. Chunked BM25 baseline table with live recorded results" width="100%"></td>
</tr>
<tr>
<td align="center"><sub>Unified diff, regression test &amp; live <code>previous_response_id</code> follow-up</sub></td>
<td align="center"><sub><code>/pipeline</code> — Stage flow &amp; recorded live benchmark table</sub></td>
</tr>
</table>

<details>
<summary><b>More live Chrome captures: Landing desk, Sticky run, Groove switcher, Dark scale, Snap radar, and Mobile (390×844)</b></summary>
<br>

| How It Works Architecture (`/how-it-works`) | Creative Mode Pitch Deck (`/pitch`) |
| :---: | :---: |
| ![ChronoTrace How It Works Architecture Guide](assets/chronotrace-how-it-works.png) | ![Creative Mode Pitch Deck](assets/chronotrace-pitch-creative-mode.png) |

| SubQ Snap Suspicion Radar (`/v1/systemone`) | Dark Ink Context Scale (`#scale`) |
| :---: | :---: |
| ![Snap suspicion bars scoring culprit commits](assets/chronotrace-snap-radar.png) | ![Built for full context 4M and Folded Envelope CTA](assets/chronotrace-dark-scale.png) |

| Sticky Pinned Causal Trail (`#how-it-traces`) | Incident Benchmark Groove Switcher (`#deliverables`) |
| :---: | :---: |
| ![Sticky Causal Trail Step 3 with Traced Stamp](assets/chronotrace-sticky-run.png) | ![Benchmark Groove Switcher and Cotton Brief](assets/chronotrace-benchmark-groove.png) |

| Mobile Landing (`390×844` · `0px` overflow) | Mobile Workbench (`390×844` · `0px` overflow) |
| :---: | :---: |
| ![ChronoTrace Landing Mobile View](assets/chronotrace-mobile-home.png) | ![ChronoTrace Workbench Mobile View](assets/chronotrace-mobile-workbench.png) |

</details>

## How anyone can use it

ChronoTrace gives reviewers **two fast ways to evaluate live `subq-savant-1.4` + `subq-snap-1.3` tracing** inside [`/workbench`](http://127.0.0.1:3000/workbench):

1. **Test immediately on 3 curated multi-commit incident repositories (`acme/checkout-relay`, `nova/edge-gateway`, `pulse/credits-engine`):** Open `/workbench`, choose an effort level (`Low`, `High`, or `Max`), pick any incident preset, and click **Run causal trace** — ChronoTrace packs all source files and `27–29` chronological commits, computes live Top-5 BM25 RAG recall side by side, scores diffs on `subq-snap-1.3`, and synthesizes the `Origin -> Amplifier -> Trigger` chain, unified diff, and regression test via `subq-savant-1.4`.
2. **Trace any live public GitHub repository (`owner/repo`):** Switch to the **Public GitHub** tab, paste any `owner/repo` slug (e.g. `vercel/next.js` or a smaller TS/Node repo) plus your failing stack trace, and click **Ingest and trace** — ChronoTrace fetches files (`max 45` default, `150 KB` cap) and chronological commit diffs live via GitHub REST and feeds the unified bundle into the same Snap + Savant pipeline, followed by live follow-up questions over `previous_response_id`.

## What it does

<table>
<tr>
<th width="50%" align="left">Inside the Forensic Workbench (<code>/workbench</code>)</th>
<th width="50%" align="left">In SubQ APIs &amp; Formal Verification</th>
</tr>
<tr valign="top">
<td>

- **Inspect multi-commit incidents or any public GitHub repo:** run live traces on three 27–29 commit benchmark repositories (`acme/checkout-relay`, `nova/edge-gateway`, `pulse/credits-engine`) or pass `owner/repo` + stack trace via the `Public GitHub` tab (`Low` / `High` / `Max` reasoning effort).
- **Trace across interacting commits:** click any node (`ORIGIN -> AMPLIFIER -> TRIGGER`) on the interactive `CausalTimelineSvg` graph to inspect commit metadata, mechanism, and why keyword retrieval missed that diff.
- **Measure RAG blindness empirically:** inspect `SubQ Snap (/v1/systemone)` suspicion bars and `SubQ Savant vs. Chunked RAG recall` (`Top-5 across shards`) computed live on the same bundle.
- **Patch, test, export, and query:** review colorized unified diffs, copy regression tests, export Markdown postmortems (`Export report`), and ask follow-up questions chained over `previous_response_id`.

</td>
<td>

- **Two-stage SubQ pipeline:** `subq-snap-1.3` parallel pre-triage (`concurrency=10`, max `35` commits, `25s` timeout) feeds `subq-savant-1.4` single-shot synthesis (`store: true`, strict JSON Schema, `max_output_tokens: 16000`, `240s` timeout).
- **Stateful context reuse:** follow-ups pass `previous_response_id` (`store: true`, `60s` timeout) so Savant reads cached repository tokens on subsequent turns without re-uploading source files (`3,456` cached input tokens measured live in E2E).
- **Formal budget state machine:** [`budget-state.mjs`](src/lib/budget-state.mjs#L1-L42) guarantees packed bundles never exceed integer bounds `(0, 4_000_000]` and seal cleanly on exit.
- **Strict negative guards:** rejects `demoOnly: true`, `replay_*` IDs, non-GitHub hosts, path traversal (`..`/`.`), and oversized payloads cleanly with HTTP `400`/`503`.

</td>
</tr>
</table>

## How ChronoTrace uses SubQ Savant and Snap

- **SubQ Snap (`subq-snap-1.3` via `POST /v1/systemone`):** Runs structured `noul` binary-probability scoring (`contributed_to_incident`) across up to `35` commits with bounded concurrency (`10`) to build a pre-triage radar (`0%`–`100%`).
- **SubQ Savant (`subq-savant-1.4` via `POST /v1/responses`):** Receives the full packed repository files, chronological commit diffs, failing stack trace, and top `10` Snap suspicion scores inside one `4M`-window call, returning structured JSON matching `CAUSAL_ANALYSIS_SCHEMA`.
- **Context persistence (`previous_response_id`):** Stores the primary response (`store: true`) and chains follow-up questions in `POST /api/followup`, enabling sub-second cached token reuse on subsequent architectural questions.

## Built with

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15">
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.7">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Vitest-3.2-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/SubQ_API-Savant_1.4_%2B_Snap_1.3-C85B3C?style=flat-square" alt="SubQ Savant 1.4 and Snap 1.3">
</p>

| Component | Role in ChronoTrace |
| --- | --- |
| **Next.js 15 App Router** | Multi-page SSR routes (`/`, `/how-it-works`, `/workbench`, `/pipeline`, `/pitch`, `/icon.svg`) and API route handlers (`/api/health`, `/api/presets`, `/api/trace`, `/api/followup`). |
| **SubQ Client & Strict Parsers** | Typed HTTP integration for `/v1/systemone` (`subq-snap-1.3`) and `/v1/responses` (`subq-savant-1.4`), schema validation without unsafe casts, and usage/cost accounting (`$0.10/M` uncached input, `$0.01/M` cached input, `$0.50/M` output). |
| **Formal Budget State Machine** | Pure ESM module [`budget-state.mjs`](src/lib/budget-state.mjs) checked exhaustively by [`verify/check.mjs`](verify/check.mjs) and mutation tested via `100x verify mutate`. |
| **Safe GitHub Repository Fetcher** | Strict slug parsing (`parseGitHubRepoSlug`), traversal guards, binary/lockfile filtering, and bounded file/commit ingestion for live public repos. |
| **Verification Tooling** | Vitest + Testing Library, `tsc --noEmit`, ESLint, ECC AgentShield, Hallmark `sloplint`, `100x verify`, `100x shots`, and Chrome DevTools live E2E verification. |

## Prerequisites

- **Node.js 22+** and **npm 10+**
- A live **SubQ API key** from [console.subq.ai](https://console.subq.ai) (`SUBQ_API_KEY`). ChronoTrace enforces live execution and returns HTTP `503` without one.
- Optional: a GitHub personal access token (`GITHUB_TOKEN`) to raise public GitHub REST limits from `60` to `5,000` requests/hour

## Quick start

```bash
git clone https://github.com/toufiqfarhan0/savant-subquadratic-.git
cd savant-subquadratic-
cp .env.example .env.local
# Set SUBQ_API_KEY=sk-proj-... in .env.local (never commit .env.local)

npm install
npm run build
npm run start -- -p 3000
```

For hot-reload development, run `npm run dev` and open `http://localhost:3000`.

| Open | What you get |
| --- | --- |
| `http://127.0.0.1:3000/` | Editorial desk view, sticky 3-step run (`#how-it-traces`), groove benchmark switcher (`#deliverables`), and folded-envelope CTA (`#scale`) |
| `http://127.0.0.1:3000/how-it-works` | Multi-section architectural guide: multi-commit failure anatomy, 5-stage live pipeline, formal invariants, and Contextmaxxing judging alignment |
| `http://127.0.0.1:3000/pitch` | 8-slide Creative Mode interactive pitch deck matching the shared page background, Navbar, and Footer |
| `http://127.0.0.1:3000/workbench` | Interactive live forensic workbench: repo intake, Snap suspicion bars, SVG causal timeline, Savant vs. BM25 RAG panel, fix patch, follow-up thread, and Markdown export |
| `http://127.0.0.1:3000/pipeline` | Three-stage SubQ pipeline breakdown alongside recorded live runs and BM25 recall comparison table |
| `http://127.0.0.1:3000/api/health` | JSON health check confirming `liveOnly: true` and `subqConfigured` boolean |

## Verification and live-only guarantees

ChronoTrace verifies state invariants, API contracts, security boundaries, and browser responsiveness through reproducible local scripts and CI ([`.github/workflows/checks.yml`](.github/workflows/checks.yml)).

### By the numbers

<table>
<tr>
<td align="center" width="25%"><h2>4M / 3.5M</h2>SubQ Savant window &amp; single-call pack cap with formal overflow guards<br><sub><code>budget-state.mjs</code> · integer exact</sub></td>
<td align="center" width="25%"><h2>33%–67%</h2>Top-5 chunked BM25 recall across benchmarks vs. full Savant chain<br><sub><code>rag-baseline.ts</code> · deterministic</sub></td>
<td align="center" width="25%"><h2>14 / 43 of 55</h2>exhaustive model states hold &amp; planted mutations killed (<code>78.2%</code>)<br><sub><code>verify/check.mjs</code> · <code>100x verify</code></sub></td>
<td align="center" width="25%"><h2>22 + E2E</h2><code>vitest</code> unit specs, <code>tsc --noEmit</code>, ESLint (<code>0</code> errors), <code>100x shots</code> &amp; Chrome E2E<br><sub><code>0</code> broken across 6 viewports</sub></td>
</tr>
</table>

### Judge the gate in 90 seconds

Reproduce every static, unit, security, and formal invariant check locally (plus live SubQ E2E with `.env.local` configured):

| Check | What it proves | Command |
| --- | --- | --- |
| **Strict Types & Lint** | Strict TypeScript (`noUncheckedIndexedAccess`), `0` ESLint errors (`1` non-blocking `@next/next/no-page-custom-font` warning on Google Fonts in `layout.tsx`) | `npm run typecheck && npm run lint` |
| **Unit & UI Contracts** | `4` Vitest files (`22` specs): packer, RAG recall proof, parsers, store eviction, API guards, React UI | `npm test` |
| **Formal Model Check** | Exhaustive 14-state BFS checking 3 safety invariants + 1 liveness property on token budget | `node verify/check.mjs` |
| **Mutation Suite & Ledger** | `0` uncovered files (`100x verify gaps`) and `43/55` planted mutations killed in `budget-state.mjs` | `npx 100x verify status && npx 100x verify gaps` |
| **Security Scan (ECC)** | AgentShield config hygiene scan on `src/` (`Grade A`, `100/100`, `0` exposed secrets or agent findings) | `npx --yes ecc-agentshield scan --path src` |
| **Live End-to-End API + SSR** | Against running `:3000`: SSR checks, negative `demoOnly`/`replay_*`/SSRF guards, real Snap + Savant call, chained `previous_response_id` (`cachedTokens=3456` measured), and `/pipeline` SSR persistence | `node verify/live-e2e.mjs` |
| **Responsive Matrix** | Playwright sweep across 6 desktop/tablet/mobile viewports (`broken: 0` on `/` and `broken: 0, weak: 0` on `/workbench`) | `npx 100x shots http://localhost:3000/workbench` |

### The failures verification catches

Real mutation testing (logged in [`verify/red/budget-state.txt`](verify/red/budget-state.txt) and [`verify/mutation/budget-state.txt`](verify/mutation/budget-state.txt)) confirms the model checker fails loudly if token bound enforcement regresses:

```text
# command: node verify/check.mjs
# defect: src/lib/budget-state.mjs:4 condition: !Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > SAVANT_WINDOW_LIMIT becomes true
# exit: 2
FAIL  budget-state. a planted defect made the check fail at src/lib/budget-state.mjs:4
The model cannot be read.
  init threw: Invalid maxTokens: 3
```

### How this meets the Contextmaxxing criteria

- **Use of long context:** Multi-commit bugs intentionally hide origin (`9a41c02`, `c41e09d`, `11b4a90`) and amplifier edits (`b72e118`, `d882a10`, `44d9c21`) behind unrelated commit messages weeks before the trigger. Short-context Top-K RAG scores `33%`–`67%` recall on these exact bundles, whereas Savant ingests the full codebase + full history in a single `4M`-capable call.
- **Technical execution:** Strictly live-only execution (`liveOnly: true`), strict JSON Schema output validation, exhaustive formal model checking on budget arithmetic, `0` console/HTTP errors across live Chrome desktop (`1440×900`) and mobile (`390×844`) E2E runs, and green CI.
- **Usefulness:** Works immediately both on realistic 27–29 commit incidents and arbitrary public GitHub repositories (`owner/repo`), outputting concrete commit-linked mechanisms, copyable diffs, regression tests, downloadable Markdown postmortems, and follow-up Q&A.
- **Originality:** Replaces disconnected RAG chunks with a temporal causal graph (`ORIGIN -> AMPLIFIER -> TRIGGER`) backed by dual SubQ orchestration (`subq-snap-1.3` `/v1/systemone` commit radar + `subq-savant-1.4` `/v1/responses` synthesis + cached `previous_response_id` follow-ups).

### Honesty: limitations

- **Live API key required:** Without `SUBQ_API_KEY` configured on the server, `/api/trace` and `/api/followup` intentionally return HTTP `503` instead of replaying mock answers.
- **Public GitHub fetch caps:** Default public repository ingestion clamps at `45` files (range `1..80`, max `150 KB` per file) and `25` commits (range `5..40`) to stay within anonymous GitHub REST rate limits (`GITHUB_TOKEN` raises the quota). Binary files and lockfiles are skipped.
- **Snap pre-triage bounds:** [`scoreCommitsWithSnap`](src/lib/subq-client.ts#L126-L240) pre-scores up to `35` commits and truncates diffs per Snap call to `2,500` characters (`1,200` chars stack trace); Savant itself still receives the full unchunked packed bundle.
- **No remote code execution & ephemeral store:** ChronoTrace never clones-and-executes target repositories or runs untrusted test suites on the server. Recorded live runs live in an in-memory LRU store (`MAX_STORED_RUNS = 24` in [`live-run-store.ts`](src/lib/live-run-store.ts#L7)) and reset on server restart.
- **Pre-flight token approximation:** Before calling SubQ, [`estimateTokens`](src/lib/repo-packer.ts#L7-L10) approximates tokens via `Math.ceil(chars / 4)` (+ `32`-token pad); post-run panels display exact `input_tokens`, `cached_tokens`, `reasoning_tokens`, and cost returned by SubQ `/v1/responses`.

## How it works

```mermaid
flowchart LR
    U[Engineer or Judge] --> UI[ChronoTrace Multi-Page UI]
    UI -->|Benchmark or Public GitHub Repo + Trace| API[POST /api/trace]
    API --> PACK[Repo + Git Diff Packer <= 3.5M Tokens]
    API --> RAG[Local 512-Token BM25 RAG Baseline]
    PACK -->|Up to 35 Commits in Parallel| SNAP[SubQ Snap 1.3 /v1/systemone]
    PACK -->|Full Repo + Chronological History + Snap Scores| SAVANT[SubQ Savant 1.4 /v1/responses]
    SAVANT -->|previous_response_id cached follow-ups| FOLLOW[POST /api/followup]
    SAVANT --> UI
    SNAP --> UI
    RAG --> UI
```

### One live trace turn, measured

```mermaid
sequenceDiagram
    actor User as Engineer in Chrome (/workbench)
    participant API as Next.js /api/trace
    participant Packer as repo-packer + budget-state
    participant Snap as SubQ Snap 1.3 (/v1/systemone)
    participant Savant as SubQ Savant 1.4 (/v1/responses)
    User->>API: POST /api/trace { mode: "preset", presetId: "stripe-webhook-pool-deadlock" }
    API->>Packer: packContext(incident, 3_500_000) -> 3,123 est. tokens (6 files, 29 commits)
    API->>Snap: scoreCommitsWithSnap(29 commits, stackTrace)
    Snap-->>API: b72e118 (1.00), 9a41c02 (1.00), f30d98a (0.92), noise (0.00)
    API->>Savant: single-shot 4M JSON Schema request (store: true)
    Savant-->>API: resp_01a25f6e... · 3/3 causal chain + unifiedDiff + regressionTest
    API-->>User: TraceRunResult rendered in SVG timeline + diff + Markdown export
    User->>Savant: POST /api/followup (previous_response_id: resp_01a25f6e...)
    Savant-->>User: Exact leaking lines & try/finally fix (cachedTokens reused server-side)
```

*Observed in live Chrome DevTools + `verify/live-e2e.mjs` verification runs on Dec 10, 2026 (`double-credit-refund-race` trace completed in `19.6s` with `3,623` input tokens / `$0.0023` and chained follow-up reused `3,456` cached input tokens; `stripe-webhook-pool-deadlock` completed live end-to-end in Chrome with chained answer `resp_01a25f72...`).*

### Source & invariant map

| Surface / Invariant | What it enforces | Exact source |
| --- | --- | --- |
| **Token budget state machine** | Integer-only bounds `(0, 4_000_000]`, overflow refusal, immutable transitions, strict `sealBudget` | [`budget-state.mjs` L1–L42](src/lib/budget-state.mjs#L1-L42) |
| **Exhaustive model checker** | Checks all 14 reachable states (`inv:never-overflows`, `inv:full-status-exact`, `inv:accepted-within-tokens`, `live:budget-eventually-seals`); `43/55` mutations killed | [`check.mjs` L1–L67](verify/check.mjs#L1-L67) · [`budget-state.txt`](verify/mutation/budget-state.txt) |
| **Repository context packer** | `3.5M` pack budget inside `4M` Savant window, `Math.ceil(chars/4)` + `32`-token pad, deterministic ordering | [`repo-packer.ts` L20–L128](src/lib/repo-packer.ts#L20-L128) |
| **SubQ Snap 1.3 pre-triage** | Parallel `POST /v1/systemone` (`subq-snap-1.3`, `noul` probability, concurrency `10`, max `35` commits, `25s` timeout) | [`subq-client.ts` L126–L240](src/lib/subq-client.ts#L126-L240) |
| **SubQ Savant 4M synthesis** | Single-shot `POST /v1/responses` (`subq-savant-1.4`, `store: true`, strict `CAUSAL_ANALYSIS_SCHEMA`, `240s` timeout) | [`subq-client.ts` L63–L124](src/lib/subq-client.ts#L63-L124) · [`L242–L349`](src/lib/subq-client.ts#L242-L349) |
| **Stateful follow-up chaining** | `POST /v1/responses` (`subq-savant-1.4`) via `previous_response_id` (`60s` timeout, input & charset bounds) | [`subq-client.ts` L351–L444](src/lib/subq-client.ts#L351-L444) |
| **Strict SubQ response & cost parser** | Rejects `status === 'failed'`, validates fields without unsafe casts, computes cost breakdown | [`subq-parsers.ts` L23–L254](src/lib/subq-parsers.ts#L23-L254) |
| **Chunked BM25 RAG comparator** | Deterministic `2048`-char sharding, Okapi BM25 (`k1=1.5`, `b=0.75`), exact culprit recall calculation | [`rag-baseline.ts` L13–L150](src/lib/rag-baseline.ts#L13-L150) |
| **Safe public GitHub ingestion** | Regex slug check, path traversal guard, binary skip, `150 KB` cap, code-first prioritization | [`github-fetcher.ts` L3–L298](src/lib/github-fetcher.ts#L3-L298) |
| **Live-only API guards** | Rejects `demoOnly: true`, `replay_*` IDs, oversized payloads (`400`), `maxDuration = 300` for Vercel, enforces `SUBQ_API_KEY` (`503`) | [`trace/route.ts` L16–L134](src/app/api/trace/route.ts#L16-L134) · [`followup/route.ts` L10–L68](src/app/api/followup/route.ts#L10-L68) · [`health/route.ts` L6–L17](src/app/api/health/route.ts#L6-L17) |
| **Live LRU store & view specs** | Ephemeral `24`-entry live trace cache and server-side benchmark presenter | [`live-run-store.ts` L1–L42](src/lib/live-run-store.ts#L1-L42) · [`preset-view-data.ts` L1–L78](src/lib/preset-view-data.ts#L1-L78) |

## HTTP API and routes

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{ ok: true, subqConfigured, liveOnly: true, defaultModels: { savant: "subq-savant-1.4", snap: "subq-snap-1.3" } }` |
| `GET` | `/api/presets` | Lists all `3` curated multi-commit incident benchmarks (`stripe-webhook-pool-deadlock`, `multi-tenant-cache-bleed`, `double-credit-refund-race`) |
| `POST` | `/api/trace` | Runs context packing + BM25 baseline + SubQ Snap + SubQ Savant (`200`), rejects `demoOnly: true` / invalid inputs (`400`), unknown preset (`404`), missing key (`503`), or upstream errors (`502`) |
| `POST` | `/api/followup` | Sends chained follow-up using `previous_response_id` (`200`), rejects `replay_*` / bad IDs (`400`), missing key (`503`), or upstream failures (`502`) |

## Curated benchmark repositories

| Preset ID | Repo | Files / Commits | Culprit Chain (`Origin -> Amplifier -> Trigger`) |
| --- | --- | --- | --- |
| `stripe-webhook-pool-deadlock` | `acme/checkout-relay` | `6` / `29` | `9a41c02 -> b72e118 -> f30d98a` |
| `multi-tenant-cache-bleed` | `nova/edge-gateway` | `4` / `27` | `c41e09d -> d882a10 -> e91f003` |
| `double-credit-refund-race` | `pulse/credits-engine` | `4` / `27` | `11b4a90 -> 44d9c21 -> 78e2f15` |

## Configuration

Copy [`.env.example`](.env.example) to `.env.local`. `.env.local` is gitignored and must never be committed.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SUBQ_API_KEY` | *(required)* | Server-side SubQ API key from [console.subq.ai](https://console.subq.ai) |
| `SUBQ_BASE_URL` | `https://api.subq.ai/v1` | SubQ REST endpoint (HTTPS enforced in production except `localhost`/`127.0.0.1`) |
| `GITHUB_TOKEN` | *(optional)* | Increases public GitHub API rate limits during live `Public GitHub` traces |
| `CHRONOTRACE_URL` | `http://127.0.0.1:3000` | Target base URL used when running `node verify/live-e2e.mjs` |

## Deploy to Vercel (Free Hobby Plan)

ChronoTrace runs natively on **Vercel Hobby (`$0/month`)**. Because Fluid Compute provides a **`300s` default execution window** on Node.js functions (also explicitly pinned via `export const maxDuration = 300` in [`trace/route.ts`](src/app/api/trace/route.ts#L10) and [`followup/route.ts`](src/app/api/followup/route.ts#L4)), long `subq-savant-1.4` single-shot traces (`13s`–`143s` measured live, `240s` API timeout) complete cleanly without `504` gateway timeouts.

1. Push your branch to GitHub (never commit `.env.local`).
2. Open [vercel.com](https://vercel.com) -> **Add New Project** -> import your public GitHub repository (`toufiqfarhan0/savant-subquadratic-`).
3. Keep the default Next.js preset (`npm run build`, Node.js `>=20`).
4. Add Environment Variables under **Project Settings -> Environment Variables**:
   - `SUBQ_API_KEY` = your key from [console.subq.ai](https://console.subq.ai)
   - `SUBQ_BASE_URL` = `https://api.subq.ai/v1` *(optional)*
   - `GITHUB_TOKEN` = *(optional, recommended for public deployments so `Public GitHub` tab traces avoid GitHub's `60 req/hr` anonymous rate limit)*
5. Click **Deploy** *(or deploy from your terminal with `npx vercel@latest --prod`)*.

> **Serverless state note:** [`live-run-store.ts`](src/lib/live-run-store.ts) keeps recorded runs in per-instance memory (`MAX_STORED_RUNS = 24`), so `/pipeline` SSR history resets on serverless cold starts. All `/workbench` live traces, diffs, regression tests, and `previous_response_id` follow-ups work independently per request. Set a spending cap in `console.subq.ai` before sharing a public URL using your API key.

## Repository layout

```text
src/
  app/
    page.tsx                  Landing desk showcase (/)
    how-it-works/page.tsx     Multi-section architecture & judging guide (/how-it-works)
    pitch/page.tsx            8-slide Creative Mode pitch deck (/pitch)
    workbench/page.tsx        Interactive forensic workbench (/workbench)
    pipeline/page.tsx         Stage breakdown and live benchmark table (/pipeline)
    api/                      /api/health, /api/presets, /api/trace, /api/followup
    globals.css               Hallmark Coral stationery tokens, desk & animation CSS
  components/                 LandingShowcase, ChronoTraceApp, TargetDeck, CausalTimelineSvg, FixAndFollowUpPanel, RagVsSavantPanel, TokenGaugeStrip, Navbar
  data/presets/               Three synthetic multi-commit OSS benchmarks + shared noise commits
  lib/                        budget-state.mjs, repo-packer.ts, rag-baseline.ts, subq-client.ts, subq-parsers.ts, github-fetcher.ts, client-validators.ts, live-run-store.ts, preset-view-data.ts
  types/                      ChronoTrace TypeScript contracts
tests/                        Vitest unit, API contract, preset proof, and React component suites
verify/                       check.mjs exhaustive model checker, live-e2e.mjs live smoke suite, ledger.tsv, history.tsv, red/, mutation/
assets/                       Verified desktop and mobile (390px) Chrome screenshots for /, /how-it-works, /workbench, /pipeline, and /pitch
DEMO_SCRIPT.md                Under-3-minute live demo runbook for video & judge walkthroughs
PITCH_DECK.md                 7-slide Markdown pitch deck mapped to Contextmaxxing judging criteria
.github/workflows/            CI pipeline (typecheck, lint, test, check.mjs, build)
```

---

<p align="center">
  Built for <b>The Contextmaxxing Competition</b> on <a href="https://subq.ai">SubQ Savant 1.4 &amp; SubQ Snap 1.3</a> · <a href="LICENSE">MIT License</a><br>
  <sub><b>ChronoTrace</b>: every causal claim backed by packed commits, verified budget bounds, and live SubQ responses.</sub>
</p>
