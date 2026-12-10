import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { buildLiveBenchmarkSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

const PIPELINE_STAGES = [
  {
    num: '01',
    title: 'Validate input & enforce liveOnly',
    file: 'src/app/api/trace/route.ts',
    endpoint: 'POST /api/trace',
    summary:
      'Rejects demoOnly payloads (400), oversized fields (githubRepo > 200, stackTrace > 32k), non-GitHub hosts, path traversal (../), and unconfigured or placeholder keys (503).',
  },
  {
    num: '02',
    title: 'Pack files & commits inside 3.5M',
    file: 'src/lib/repo-packer.ts',
    endpoint: 'budget-state.mjs',
    summary:
      'Sorts source files lexicographically and commit diffs chronologically through an immutable token-budget state machine reserving 500K tokens inside Savant’s 4M window.',
  },
  {
    num: '03',
    title: 'Measure chunked BM25 baseline',
    file: 'src/lib/rag-baseline.ts',
    endpoint: 'Top-5 x 2048c',
    summary:
      'Shards the exact same repository bundle into 2048-character (~512-token) windows with Okapi BM25 scoring to expose which historical commits lexical search drops.',
  },
  {
    num: '04',
    title: 'Pre-triage diffs in SubQ Snap 1.3',
    file: 'src/lib/subq-client.ts',
    endpoint: 'POST /v1/systemone',
    summary:
      'Scores up to 35 commit diffs in parallel (concurrency 10, 25s timeout) using structured noul probability classification to rank suspicion from 0.00 to 1.00.',
  },
  {
    num: '05',
    title: 'Synthesize 4M context in Savant 1.4',
    file: 'src/lib/subq-client.ts',
    endpoint: 'POST /v1/responses',
    summary:
      'Reads all packed files, commit history, failing trace, and top 10 Snap priors in one call, emitting strict CAUSAL_ANALYSIS_SCHEMA JSON with stored state for follow-ups.',
  },
] as const;

const MULTI_COMMIT_EXAMPLE = [
  {
    role: 'Origin',
    sha: '9a41c02',
    when: 'Week 1 (Sep 18)',
    file: 'config/runtime-flags.ts',
    change: 'chore(flags): turn off watchdog reaper during postgres 17 migration',
    ragStatus: 'Invisible to BM25 (0 crash keywords)',
  },
  {
    role: 'Amplifier',
    sha: 'b72e118',
    when: 'Week 6 (Oct 29)',
    file: 'src/queue/retry-worker.ts',
    change: 'perf(queue): raise MAX_BURST_FANOUT from 4 to 24 for surge traffic',
    ragStatus: 'Top-5 shard score only (no leak path)',
  },
  {
    role: 'Trigger',
    sha: 'f30d98a',
    when: 'Week 10 (Dec 03)',
    file: 'src/webhooks/dispatcher.ts',
    change: 'fix(webhooks): return early on duplicate delivery before try/finally',
    ragStatus: 'Missed or disconnected from pool.release()',
  },
] as const;

const FORMAL_INVARIANTS = [
  {
    id: 'inv:never-overflows',
    scope: 'Safety invariant (14 states)',
    property: 'usedTokens always remains within [0, maxTokens] across all sequences.',
  },
  {
    id: 'inv:full-status-exact',
    scope: 'Safety invariant (14 states)',
    property: 'Status equals full if and only if usedTokens reaches maxTokens.',
  },
  {
    id: 'inv:accepted-within-tokens',
    scope: 'Safety invariant (14 states)',
    property: 'Accepted item count never exceeds total allocated tokens.',
  },
  {
    id: 'live:budget-eventually-seals',
    scope: 'Liveness property (7 open states)',
    property: 'Every open budget session seals cleanly without deadlock under strong fairness.',
  },
] as const;

const JUDGING_PILLARS = [
  {
    criterion: 'Use of long context',
    proof:
      'Packs whole repositories + multi-month git diffs + stack traces into one 4M-capable Savant call; Top-5 BM25 RAG reaches only 33%–67% recall on the exact same bundles.',
  },
  {
    criterion: 'Technical execution',
    proof:
      'Strict live-only execution (liveOnly: true), CAUSAL_ANALYSIS_SCHEMA validation, exhaustive 14-state BFS check, 43/55 planted mutation kills, 22 Vitest tests, and CI.',
  },
  {
    criterion: 'Usefulness',
    proof:
      'Works on curated benchmarks or any public GitHub owner/repo, outputting an interactive SVG causal chain, unified diff, regression test, Markdown report, and Q&A.',
  },
  {
    criterion: 'Originality',
    proof:
      'Combines SubQ Snap 1.3 (/v1/systemone) parallel commit suspicion scoring with SubQ Savant 1.4 (/v1/responses) temporal graph synthesis and previous_response_id caching.',
  },
] as const;

export default function HowItWorksPage() {
  const specs = buildLiveBenchmarkSpecs();
  const subqOnline = Boolean(getSubqConfig());

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Section 1: Felt Desk Hero */}
      <section className="desk border-b border-[var(--color-rule)] pb-14 md:pb-20">
        <Navbar activeRoute="how-it-works" />

        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 pt-8 lg:grid-cols-12 lg:items-end md:px-10 md:pt-12">
          <div className="lg:col-span-7">
            <h1 className="max-w-[16ch] text-[clamp(2.35rem,4.4vw,3.8rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-[var(--color-ink)]">
              How one 4M-token pass replaces fragile retrieval.
            </h1>
            <p className="mt-4 max-w-[56ch] text-[17px] leading-[1.55] text-[var(--color-ink-2)]">
              A detailed breakdown of ChronoTrace: multi-commit failure anatomy, formal token budget
              packing, dual SubQ Snap 1.3 and Savant 1.4 orchestration, and reproducible checks.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link href="/workbench" className="btn btn-ink whitespace-nowrap text-[14px] no-underline">
                Open live workbench
              </Link>
              <Link href="/pipeline" className="stock-action whitespace-nowrap text-[14px] no-underline">
                View pipeline benchmarks
              </Link>
            </div>
          </div>

          <div className="stock p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-3">
              <span className="text-[14px] font-semibold text-[var(--color-print)]">
                Runtime telemetry summary
              </span>
              <span className="coral-stamp">
                {subqOnline ? 'Live SubQ ready' : 'API key required'}
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-[13px]">
              <div>
                <dt className="text-[var(--color-muted)]">Context ceiling</dt>
                <dd className="fig mt-0.5 text-[18px] font-semibold text-[var(--color-print)]">
                  3.5M / 4.0M
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Pre-triage model</dt>
                <dd className="mt-0.5 font-mono text-[14px] font-medium text-[var(--color-print)]">
                  subq-snap-1.3
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Synthesis model</dt>
                <dd className="mt-0.5 font-mono text-[14px] font-medium text-[var(--color-print)]">
                  subq-savant-1.4
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-muted)]">Verified invariants</dt>
                <dd className="fig mt-0.5 text-[18px] font-semibold text-[var(--color-print)]">
                  14 states exhaustive
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Section 2: Why Chunked RAG Misses Causal Chains */}
        <section
          id="rag-failure"
          aria-labelledby="rag-failure-heading"
          className="border-b border-[var(--color-rule)] py-14 md:py-20"
        >
          <div className="mx-auto max-w-[1440px] px-4 md:px-10">
            <h2
              id="rag-failure-heading"
              className="max-w-[26ch] text-[clamp(1.75rem,3vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--color-ink)]"
            >
              Why Top-K vector search drops historical bugs.
            </h2>
            <p className="mt-3 max-w-[60ch] text-[16px] leading-[1.55] text-[var(--color-ink-2)]">
              Stack traces expose the final symptom line, not the configuration toggle or queue
              amplifier committed months earlier. In acme/checkout-relay, three commits over ten
              weeks interact only under burst duplicate webhooks.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {MULTI_COMMIT_EXAMPLE.map((item) => (
                <article key={item.sha} className="stock flex min-w-0 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-3">
                      <span className="text-[13px] font-semibold text-[var(--color-paid)]">
                        {item.role}
                      </span>
                      <span className="fig font-mono text-[13px] text-[var(--color-muted)]">
                        {item.sha} · {item.when}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-[12px] text-[var(--color-muted)]">{item.file}</p>
                    <h3 className="mt-2 text-[17px] font-semibold leading-snug text-[var(--color-print)]">
                      {item.change}
                    </h3>
                  </div>
                  <p className="mt-4 border-t border-[var(--color-rule)] pt-3 text-[13px] text-[var(--color-ink-2)]">
                    <span className="font-medium text-[var(--color-print)]">BM25 RAG:</span>{' '}
                    {item.ragStatus}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Five-Stage Live Execution Architecture */}
        <section
          id="five-stages"
          aria-labelledby="five-stages-heading"
          className="border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] py-14 md:py-20"
        >
          <div className="mx-auto max-w-[1440px] px-4 md:px-10">
            <h2
              id="five-stages-heading"
              className="max-w-[26ch] text-[clamp(1.75rem,3vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--color-ink)]"
            >
              Five synchronous steps per trace.
            </h2>
            <p className="mt-3 max-w-[58ch] text-[16px] leading-[1.55] text-[var(--color-ink-2)]">
              Every live trace inside /workbench runs the same verified pipeline before returning a
              patch, regression test, and cached response handle for follow-up queries.
            </p>

            <ol className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-5" role="list">
              {PIPELINE_STAGES.map((stage) => (
                <li key={stage.num} className="stock flex min-w-0 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="fig text-[14px] font-semibold text-[var(--color-paid)]">
                        {stage.num}
                      </span>
                      <code className="font-mono text-[12px] text-[var(--color-muted)]">
                        {stage.endpoint}
                      </code>
                    </div>
                    <h3 className="mt-3 text-[17px] font-semibold leading-snug text-[var(--color-print)]">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[1.55] text-[var(--color-ink-2)]">
                      {stage.summary}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-[var(--color-rule)] pt-2.5 font-mono text-[12px] text-[var(--color-muted)]">
                    {stage.file}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Section 4: Formal Invariants & Benchmark Recall Proof */}
        <section
          id="invariants"
          aria-labelledby="invariants-heading"
          className="border-b border-[var(--color-rule)] py-14 md:py-20"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 lg:grid-cols-12 md:px-10">
            <div className="lg:col-span-6">
              <h2
                id="invariants-heading"
                className="text-[clamp(1.7rem,2.8vw,2.35rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--color-ink)]"
              >
                Formal token budget invariants &amp; mutation kills.
              </h2>
              <p className="mt-3 max-w-[54ch] text-[15px] leading-[1.55] text-[var(--color-ink-2)]">
                Context packing delegates all integer bounds checking to{' '}
                <code className="font-mono text-[var(--color-print)]">src/lib/budget-state.mjs</code>,
                exhaustively model-checked across 14 reachable states and mutation-tested to catch
                off-by-one and overflow defects (43 of 55 planted mutations killed, 78.2%).
              </p>

              <div className="stock-flat mt-6 divide-y divide-[var(--color-rule)]">
                {FORMAL_INVARIANTS.map((inv) => (
                  <div key={inv.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="font-mono text-[13px] font-semibold text-[var(--color-print)]">
                        {inv.id}
                      </code>
                      <span className="text-[12px] font-medium text-[var(--color-muted)]">
                        {inv.scope}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14px] text-[var(--color-ink-2)]">{inv.property}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <h2 className="text-[clamp(1.7rem,2.8vw,2.35rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--color-ink)]">
                Measured benchmark bundles.
              </h2>
              <p className="mt-3 max-w-[54ch] text-[15px] leading-[1.55] text-[var(--color-ink-2)]">
                All three curated incident repositories pack completely under 3.5M tokens while
                deterministic Top-5 BM25 misses at least one root commit in every case.
              </p>

              <div className="stock mt-6 overflow-x-auto">
                <table className="w-full min-w-[460px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--color-rule)] text-[var(--color-muted)]">
                      <th className="px-4 py-3 font-medium">Repository</th>
                      <th className="px-4 py-3 font-medium">Files / Commits</th>
                      <th className="px-4 py-3 font-medium">Packed tok</th>
                      <th className="px-4 py-3 font-medium">BM25 recall</th>
                      <th className="px-4 py-3 font-medium">Live status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-rule)]">
                    {specs.map((spec) => (
                      <tr key={spec.id}>
                        <td className="px-4 py-3 font-mono font-medium text-[var(--color-print)]">
                          {spec.repoName}
                        </td>
                        <td className="fig px-4 py-3 text-[var(--color-ink-2)]">
                          {spec.filesCount} / {spec.commitsCount}
                        </td>
                        <td className="fig px-4 py-3 text-[var(--color-ink-2)]">
                          {spec.estimatedTokens.toLocaleString('en-US')}
                        </td>
                        <td className="fig px-4 py-3 text-[var(--color-muted)]">
                          {Math.round(spec.ragBaseline.recall * 100)}%
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/workbench?preset=${encodeURIComponent(spec.id)}`}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 font-medium text-[var(--color-print)] underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                          >
                            {spec.liveResult ? 'View trace' : 'Run live'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Dark Ink Board — Contextmaxxing Judging Criteria & SubQ Pricing */}
        <section id="judging-alignment" aria-labelledby="judging-heading" className="board py-16 md:py-20">
          <div className="mx-auto max-w-[1440px] px-4 md:px-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2
                  id="judging-heading"
                  className="max-w-[22ch] text-[clamp(1.75rem,3vw,2.6rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--color-board-type)]"
                >
                  Built directly around the four competition criteria.
                </h2>
                <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.55] text-[var(--color-board-type)] opacity-85">
                  Every component maps directly to Subquadratic’s evaluation bar plus transparent
                  per-million-token pricing ($0.10/M uncached input, $0.01/M cached via
                  previous_response_id, $0.50/M output).
                </p>
              </div>
              <Link href="/workbench" className="stock-action whitespace-nowrap text-[14px] no-underline">
                Run a live trace now
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              {JUDGING_PILLARS.map((pillar) => (
                <article key={pillar.criterion} className="board-card p-6">
                  <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--color-print)]">
                    {pillar.criterion}
                  </h3>
                  <p className="mt-3 text-[14px] leading-[1.6] text-[var(--color-ink-2)]">
                    {pillar.proof}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-8 text-[13px] text-[var(--color-muted)]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
            ChronoTrace
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Overview
            </Link>
            <Link
              href="/workbench"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Workbench
            </Link>
            <Link
              href="/pipeline"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Pipeline
            </Link>
            <Link
              href="/pitch"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Pitch
            </Link>
            <span>SubQ Savant 1.4 and SubQ Snap 1.3</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
